import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Users, CalendarDays, BarChart, Server, Activity, ArrowUpRight, 
  RefreshCw, Plus, Globe, Brain, Mail, Database, CheckCircle, AlertTriangle, Send, Layers
} from 'lucide-react';
import { useDashboard } from '../../../hooks/useDashboard';
import { useToast } from '../../../components/Toast';
import { AutonomousProspectingWidget } from '../../../components/AutonomousProspectingWidget';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data, loading, error, refresh, selectedPipelineId, setSelectedPipelineId } = useDashboard();

  const handleRefresh = async () => {
    await refresh();
    toast('Dashboard metrics updated.', 'info', 'Stats Refreshed');
  };

  // Skeleton Loader View
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        {/* Welcome Section Skeleton */}
        <div className="h-10 bg-card rounded-xl border border-card-border w-1/3" />
        
        {/* KPI Grid Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-card border border-card-border rounded-xl" />
          ))}
        </div>

        {/* Mid Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-64 bg-card border border-card-border rounded-xl lg:col-span-2" />
          <div className="h-64 bg-card border border-card-border rounded-xl" />
        </div>

        {/* Bottom Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-72 bg-card border border-card-border rounded-xl lg:col-span-2" />
          <div className="h-72 bg-card border border-card-border rounded-xl" />
        </div>
      </div>
    );
  }

  // Error Alert View
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-status-lost/20 bg-status-lost/5 rounded-xl text-center space-y-4 max-w-lg mx-auto">
        <AlertTriangle size={36} className="text-status-lost animate-bounce" />
        <h3 className="text-lg font-bold font-brand">Failed to Load Dashboard Stats</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{error}</p>
        <button
          onClick={handleRefresh}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-lg shadow-sm"
        >
          <RefreshCw size={14} />
          Retry Connection
        </button>
      </div>
    );
  }

  const metrics = data?.metrics || { totalLeads: 0, todayLeads: 0, weekLeads: 0, monthLeads: 0, storageRoomPending: 0, storageRoomProcessing: 0, emailsSent: 0, emailsNotSent: 0 };
  const modules7 = data?.modules7Breakdown || {};
  const recentlyAdded = data?.recentlyAdded || [];
  const currentPipeline = selectedPipelineId || 'ALL';
  const statusBreakdown = data?.statusBreakdown || {};
  const sourceBreakdown = data?.sourceBreakdown || {};
  const scraperJobs = data?.scraperJobs || [];

  // Compute Scraper summaries
  const totalJobs = scraperJobs.length;
  const completedJobs = scraperJobs.filter((j: any) => j.status === 'done' || j.status === 'completed').length;
  const failedJobs = scraperJobs.filter((j: any) => j.status === 'error' || j.status === 'failed').length;
  const runningJobs = scraperJobs.filter((j: any) => j.status === 'started' || j.status === 'running').length;

  const googleMapsLeads = (sourceBreakdown['GoogleMaps'] || 0) + (sourceBreakdown['Google Maps'] || 0);
  const justDialLeads = (sourceBreakdown['JustDial'] || 0) + (sourceBreakdown['Just Dial'] || 0);
  const systemStatus = data?.systemStatus || { api: 'online', database: 'online', aiService: 'online', emailService: 'online' };

  return (
    <div className="space-y-6">
      
      {/* 1. Page Header & Welcome panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <h2 className="text-xl font-bold font-brand tracking-tight">Workstation Dashboard</h2>
          <p className="text-xs text-muted-foreground">Admin-scoped real-time telemarketing yield and lead analytics.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button 
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg transition-colors"
          >
            <RefreshCw size={12} />
            Sync Metrics
          </button>
        </div>
      </div>

      {/* AUTONOMOUS PROSPECTING LIVE STATUS WIDGET */}
      <AutonomousProspectingWidget />

      {/* Staging Area Banner */}
      {(metrics.unimportedLeads ?? 0) > 0 && (
        <div className="bg-primary/10 border border-primary/30 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/20 rounded-lg text-primary">
              <Database size={20} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">
                {metrics.unimportedLeads} Discovered Leads Available in Staging
              </h4>
              <p className="text-xs text-muted-foreground">
                Raw scraped business profiles are saved in your database. Select and import them into your active CRM workstation.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/lead-discovery/history')}
            className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg transition-colors shadow flex-shrink-0"
          >
            Review & Import Leads
          </button>
        </div>
      )}

      {/* 2. REAL-TIME 24/7 PIPELINE COUNTERS */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Activity size={14} className="text-primary" /> 24/7 System Engine Real-Time Status
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          
          {/* Card 1: Total Pending in Storage Room */}
          <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1 hover:border-primary/40 transition-all">
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Storage Room Pending</span>
              <Database size={14} className="text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-foreground tracking-tight">{metrics.storageRoomPending ?? 0}</p>
            <p className="text-[10px] text-muted-foreground font-medium">Raw Leads Queued in Room</p>
          </div>

          {/* Card 2: Currently Working */}
          <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1 hover:border-primary/40 transition-all">
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Currently Working</span>
              <RefreshCw size={14} className="text-blue-500 animate-spin" />
            </div>
            <p className="text-2xl font-bold text-blue-500 tracking-tight">{metrics.storageRoomProcessing ?? 0}</p>
            <p className="text-[10px] text-muted-foreground font-medium">Active Worker Pipeline</p>
          </div>

          {/* Card 3: Total Emails Sent */}
          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=TOTAL_EMAILS_SENT`)}
            className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1 hover:border-emerald-500/50 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Total Emails Sent</span>
              <Send size={14} className="text-emerald-500 group-hover:scale-110 transition-transform" />
            </div>
            <p className="text-2xl font-bold text-emerald-500 tracking-tight">{metrics.emailsSent ?? 0}</p>
            <p className="text-[10px] text-emerald-400/80 font-bold group-hover:underline flex items-center gap-1">
              Delivered Outreach Emails <ArrowUpRight size={10} />
            </p>
          </div>

          {/* Card 4: Total Emails Not Sent */}
          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=NO_EMAIL_LEADS`)}
            className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1 hover:border-primary/40 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Emails Not Sent</span>
              <Globe size={14} className="text-purple-500 group-hover:scale-110 transition-transform" />
            </div>
            <p className="text-2xl font-bold text-purple-400 tracking-tight">{modules7?.m8NoEmailLeads ?? metrics.emailsNotSent ?? 0}</p>
            <p className="text-[10px] text-purple-400/80 font-bold group-hover:underline flex items-center gap-1">
              Phone & Web Manual Queue <ArrowUpRight size={10} />
            </p>
          </div>

          {/* Card 5: Duplicates Skipped */}
          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=DUPLICATES`)}
            className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1 hover:border-rose-500/50 transition-all cursor-pointer group bg-rose-500/5"
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
              <span>Duplicates Skipped</span>
              <Layers size={14} className="text-rose-500 group-hover:scale-110 transition-transform" />
            </div>
            <p className="text-2xl font-bold text-rose-400 tracking-tight">{metrics.duplicatesSkipped ?? 0}</p>
            <p className="text-[10px] text-rose-400/80 font-bold group-hover:underline flex items-center gap-1">
              Conflicts Avoided <ArrowUpRight size={10} />
            </p>
          </div>

        </div>
      </div>

      {/* 7-MODULE PIPELINE PROGRESS GRID */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-card-border pb-2">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Layers size={14} className="text-primary" /> 7-Module Pipeline Real-Time Lead Breakdown
          </h3>

          {/* PIPELINE SELECTOR & SEARCH BAR */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-muted-foreground uppercase">Filter Pipeline:</span>
            <select
              value={currentPipeline}
              onChange={(e) => setSelectedPipelineId && setSelectedPipelineId(e.target.value)}
              className="bg-card border border-card-border rounded-lg px-2.5 py-1 text-xs text-foreground focus:outline-none focus:border-primary font-mono max-w-[200px]"
            >
              <option value="ALL">All Pipelines (Global)</option>
              {data?.availablePipelines?.map((pId: string) => (
                <option key={pId} value={pId}>Pipeline: {pId}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-10 gap-2">
          
          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=M1_RAW`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-amber-500/50 hover:scale-[1.02] cursor-pointer transition-all group"
          >
            <div className="text-[10px] font-bold text-amber-400 uppercase flex items-center justify-between">
              <span>M1: Raw Pool</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-foreground">{modules7?.m1StorageRoomPending ?? 0}</p>
            <p className="text-[9px] text-muted-foreground font-medium">Storage Room</p>
          </div>

          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=M2_CRM`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-blue-500/50 hover:scale-[1.02] cursor-pointer transition-all group"
          >
            <div className="text-[10px] font-bold text-blue-400 uppercase flex items-center justify-between">
              <span>M2: CRM</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-foreground">{modules7?.m2CrmImported ?? 0}</p>
            <p className="text-[9px] text-muted-foreground font-medium">Unique Leads</p>
          </div>

          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=M3_EMAILS_FOUND`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-emerald-500/50 hover:scale-[1.02] cursor-pointer transition-all group"
          >
            <div className="text-[10px] font-bold text-emerald-400 uppercase flex items-center justify-between">
              <span>M3: Emails</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-emerald-400">{modules7?.m3EmailDiscovered ?? 0}</p>
            <p className="text-[9px] text-muted-foreground font-medium">Domain Emails</p>
          </div>

          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=M4_WEB_AUDITED`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-cyan-500/50 hover:scale-[1.02] cursor-pointer transition-all group"
          >
            <div className="text-[10px] font-bold text-cyan-400 uppercase flex items-center justify-between">
              <span>M4: Audited</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-foreground">{modules7?.m4WebsitesAudited ?? 0}</p>
            <p className="text-[9px] text-muted-foreground font-medium">Health Audited</p>
          </div>

          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=M5_AI_SCORED`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-violet-500/50 hover:scale-[1.02] cursor-pointer transition-all group"
          >
            <div className="text-[10px] font-bold text-violet-400 uppercase flex items-center justify-between">
              <span>M5: Scored</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-foreground">{modules7?.m5AiScored ?? 0}</p>
            <p className="text-[9px] text-muted-foreground font-medium">AI Scored</p>
          </div>

          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=M6_DRAFTS_BUILT`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-pink-500/50 hover:scale-[1.02] cursor-pointer transition-all group"
          >
            <div className="text-[10px] font-bold text-pink-400 uppercase flex items-center justify-between">
              <span>M6: Drafts</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-foreground">{modules7?.m6AiDraftsGenerated ?? 0}</p>
            <p className="text-[9px] text-muted-foreground font-medium">Outreach Drafts</p>
          </div>

          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=M7_SMTP_QUEUED`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-indigo-500/50 hover:scale-[1.02] cursor-pointer transition-all group"
          >
            <div className="text-[10px] font-bold text-indigo-400 uppercase flex items-center justify-between">
              <span>M7: Queued</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-foreground">{modules7?.m7SmtpQueued ?? 0}</p>
            <p className="text-[9px] text-muted-foreground font-medium">Multi-SMTP Ready</p>
          </div>

          {/* 8th Card: No Email Leads */}
          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=NO_EMAIL_LEADS`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-purple-500/50 hover:scale-[1.02] cursor-pointer transition-all group bg-purple-500/5"
          >
            <div className="text-[10px] font-bold text-purple-400 uppercase flex items-center justify-between">
              <span>No Email Leads</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-purple-400">{modules7?.m8NoEmailLeads ?? metrics.emailsNotSent ?? 0}</p>
            <p className="text-[9px] text-purple-400/80 font-medium">Phone & Web Queue</p>
          </div>

          {/* 9th Card: Emails Sent */}
          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=TOTAL_EMAILS_SENT`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-emerald-500/50 hover:scale-[1.02] cursor-pointer transition-all group bg-emerald-500/5"
          >
            <div className="text-[10px] font-bold text-emerald-400 uppercase flex items-center justify-between">
              <span>Emails Sent</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-emerald-400">{modules7?.m7EmailsSent ?? metrics.emailsSent ?? 0}</p>
            <p className="text-[9px] text-emerald-400/80 font-medium">Delivered Outreach</p>
          </div>

          {/* 10th Card: Duplicates Skipped */}
          <div 
            onClick={() => navigate(`/pipeline-leads?pipelineId=${currentPipeline}&module=DUPLICATES`)}
            className="bg-card border border-card-border p-3 rounded-xl shadow-sm space-y-1 hover:border-rose-500/50 hover:scale-[1.02] cursor-pointer transition-all group bg-rose-500/5"
          >
            <div className="text-[10px] font-bold text-rose-400 uppercase flex items-center justify-between">
              <span>Duplicates</span>
              <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <p className="text-xl font-bold text-rose-400">{modules7?.m10DuplicatesSkipped ?? metrics.duplicatesSkipped ?? 0}</p>
            <p className="text-[9px] text-rose-400/80 font-medium">Conflicts Avoided</p>
          </div>

        </div>
      </div>

      {/* 3. KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Active CRM Leads */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm flex justify-between items-start">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Active CRM Leads</span>
            <h3 className="text-2xl font-bold font-brand">{metrics.totalLeads}</h3>
            <div className="flex items-center gap-1 text-[10px] text-status-interested font-semibold">
              <ArrowUpRight size={12} />
              <span>Imported & Workable</span>
            </div>
          </div>
          <div className="p-2.5 bg-primary/10 rounded-lg text-primary">
            <Users size={20} />
          </div>
        </div>

        {/* Card 2: Discovered Staging Leads */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm flex justify-between items-start">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Discovered Staging</span>
            <h3 className="text-2xl font-bold font-brand">{metrics.unimportedLeads || 0}</h3>
            <div className="flex items-center gap-1 text-[10px] text-sky-500 font-semibold">
              <ArrowUpRight size={12} />
              <span>Raw Scraped Data</span>
            </div>
          </div>
          <div className="p-2.5 bg-sky-500/10 rounded-lg text-sky-500">
            <Database size={20} />
          </div>
        </div>

        {/* Card 3: Added This Week */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm flex justify-between items-start">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Added This Week</span>
            <h3 className="text-2xl font-bold font-brand">{metrics.weekLeads}</h3>
            <div className="flex items-center gap-1 text-[10px] text-status-interested font-semibold">
              <ArrowUpRight size={12} />
              <span>Weekly Yield</span>
            </div>
          </div>
          <div className="p-2.5 bg-status-interested/10 rounded-lg text-status-interested">
            <BarChart size={20} />
          </div>
        </div>

        {/* Card 4: Added This Month */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm flex justify-between items-start">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Scraped This Month</span>
            <h3 className="text-2xl font-bold font-brand">{metrics.monthLeads}</h3>
            <div className="flex items-center gap-1 text-[10px] text-status-interested font-semibold">
              <ArrowUpRight size={12} />
              <span>Monthly Volume</span>
            </div>
          </div>
          <div className="p-2.5 bg-status-followup/10 rounded-lg text-status-followup">
            <Activity size={20} />
          </div>
        </div>

      </div>

      {/* 3. Mid Grid: Quick Actions, Scraper Status & System Health */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Quick Actions Panel */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Workspace Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={() => navigate('/leads')}
              className="flex flex-col items-center gap-2 p-4 border border-card-border hover:border-primary/20 hover:bg-primary/5 rounded-xl text-center transition-all group"
            >
              <Plus size={16} className="text-primary group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold">Explore Leads</span>
            </button>
            <button 
              onClick={() => navigate('/website-audit')}
              className="flex flex-col items-center gap-2 p-4 border border-card-border hover:border-sky-500/20 hover:bg-sky-500/5 rounded-xl text-center transition-all group"
            >
              <Globe size={16} className="text-sky-500 group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold">Website Audit</span>
            </button>
            <button 
              onClick={() => navigate('/ai-score')}
              className="flex flex-col items-center gap-2 p-4 border border-card-border hover:border-status-interested/20 hover:bg-status-interested/5 rounded-xl text-center transition-all group"
            >
              <Brain size={16} className="text-status-interested group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold">Generate Pitch</span>
            </button>
            <button 
              onClick={() => navigate('/campaigns')}
              className="flex flex-col items-center gap-2 p-4 border border-card-border hover:border-status-followup/20 hover:bg-status-followup/5 rounded-xl text-center transition-all group"
            >
              <Mail size={16} className="text-status-followup group-hover:scale-110 transition-transform" />
              <span className="text-xs font-semibold">Campaign SMTP</span>
            </button>
          </div>
        </div>

        {/* Scraper Status Panel */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Scraper Engine</h3>
            <span className="text-[10px] bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">{totalJobs} Total Jobs</span>
          </div>
          <div className="space-y-3.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-muted-foreground">Google Maps Provider</span>
              <span className="font-bold flex items-center gap-1 text-status-interested">
                <CheckCircle size={12} /> Active
              </span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-muted-foreground">JustDial Provider</span>
              <span className="font-bold flex items-center gap-1 text-status-interested">
                <CheckCircle size={12} /> Active
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-card-border text-center">
              <div>
                <p className="text-xs text-muted-foreground font-semibold">Running</p>
                <p className="text-base font-bold text-foreground">{runningJobs}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-semibold">Succeeded</p>
                <p className="text-base font-bold text-status-interested">{completedJobs}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-semibold">Failed</p>
                <p className="text-base font-bold text-status-lost">{failedJobs}</p>
              </div>
            </div>
          </div>
        </div>

        {/* System Health Panel */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">System Services Health</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs border-b border-card-border/50 pb-2">
              <div className="flex items-center gap-2">
                <Server size={14} className="text-primary" />
                <span className="font-semibold">Axios API Gateway</span>
              </div>
              <span className={`text-[10px] font-black uppercase ${systemStatus.api === 'online' ? 'text-status-interested' : 'text-status-lost'}`}>
                {systemStatus.api || 'ONLINE'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs border-b border-card-border/50 pb-2">
              <div className="flex items-center gap-2">
                <Database size={14} className="text-sky-500" />
                <span className="font-semibold">MongoDB Database</span>
              </div>
              <span className={`text-[10px] font-black uppercase ${systemStatus.database === 'online' ? 'text-status-interested' : 'text-status-lost'}`}>
                {systemStatus.database || 'ONLINE'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs border-b border-card-border/50 pb-2">
              <div className="flex items-center gap-2">
                <Brain size={14} className="text-status-interested" />
                <span className="font-semibold">AI Scoring Core</span>
              </div>
              <span className={`text-[10px] font-black uppercase ${systemStatus.aiService === 'online' ? 'text-status-interested' : 'text-status-followup'}`}>
                {systemStatus.aiService || 'ONLINE'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-status-followup" />
                <span className="font-semibold">SMTP Email Node</span>
              </div>
              <span className={`text-[10px] font-black uppercase ${systemStatus.emailService === 'online' ? 'text-status-interested' : 'text-status-followup'}`}>
                {systemStatus.emailService || 'ONLINE'}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* 4. Bottom Grid: Visual Charts & Recently Added Table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Visual yield Charts (CSS bar gauges) */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-5 lg:col-span-1 text-left">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Scraper Yield Breakdown</h3>
          
          {/* Yield by Source */}
          <div className="space-y-3">
            <span className="text-[11px] font-semibold text-muted-foreground">Lead Source Yield Ratios</span>
            <div className="space-y-2">
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>Google Maps</span>
                  <span>{googleMapsLeads} leads</span>
                </div>
                <div className="w-full h-2 rounded bg-muted overflow-hidden">
                  <div 
                    className="h-full bg-primary" 
                    style={{ 
                      width: `${
                        metrics.totalLeads > 0 
                          ? (googleMapsLeads / metrics.totalLeads) * 100 
                          : 0
                      }%` 
                    }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>JustDial</span>
                  <span>{justDialLeads} leads</span>
                </div>
                <div className="w-full h-2 rounded bg-muted overflow-hidden">
                  <div 
                    className="h-full bg-sky-500" 
                    style={{ 
                      width: `${
                        metrics.totalLeads > 0 
                          ? (justDialLeads / metrics.totalLeads) * 100 
                          : 0
                      }%` 
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* CRM Status Ratios */}
          <div className="space-y-3 pt-3 border-t border-card-border">
            <span className="text-[11px] font-semibold text-muted-foreground">Pipeline Status Distribution</span>
            <div className="grid grid-cols-2 gap-2 text-center text-xs">
              <div className="p-2 border border-card-border rounded-lg">
                <p className="text-[10px] font-bold text-status-new uppercase">NEW</p>
                <p className="text-sm font-extrabold">{statusBreakdown['NEW'] || 0}</p>
              </div>
              <div className="p-2 border border-card-border rounded-lg">
                <p className="text-[10px] font-bold text-sky-500 uppercase">QUALIFIED</p>
                <p className="text-sm font-extrabold">{statusBreakdown['QUALIFIED'] || 0}</p>
              </div>
              <div className="p-2 border border-card-border rounded-lg">
                <p className="text-[10px] font-bold text-status-interested uppercase">INTERESTED</p>
                <p className="text-sm font-extrabold">{statusBreakdown['INTERESTED'] || 0}</p>
              </div>
              <div className="p-2 border border-card-border rounded-lg">
                <p className="text-[10px] font-bold text-status-followup uppercase">FOLLOW UP</p>
                <p className="text-sm font-extrabold">{statusBreakdown['FOLLOW_UP'] || 0}</p>
              </div>
            </div>
          </div>

        </div>

        {/* Recently Added Leads List Table */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Recently Harvested Leads</h3>
            <button 
              onClick={() => navigate('/leads')}
              className="text-xs font-bold text-primary hover:text-primary-hover flex items-center gap-1 transition-colors"
            >
              Manage all leads
              <ArrowUpRight size={14} />
            </button>
          </div>

          {recentlyAdded.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center space-y-2 border border-dashed border-card-border rounded-xl">
              <Users size={24} className="text-muted-foreground/30" />
              <p className="text-xs text-muted-foreground">No leads present in database. Click "Sync" or launch scraper.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-card-border rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-muted/40 border-b border-card-border">
                    <th className="p-3 font-bold text-muted-foreground uppercase tracking-wider">Business Name</th>
                    <th className="p-3 font-bold text-muted-foreground uppercase tracking-wider">Category</th>
                    <th className="p-3 font-bold text-muted-foreground uppercase tracking-wider">Source</th>
                    <th className="p-3 font-bold text-muted-foreground uppercase tracking-wider">Rating</th>
                    <th className="p-3 font-bold text-muted-foreground uppercase tracking-wider">Date Scraped</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border">
                  {recentlyAdded.map((lead) => (
                    <tr 
                      key={lead._id}
                      onClick={() => navigate(`/leads/${lead._id}`)}
                      className="hover:bg-muted/30 cursor-pointer transition-colors"
                    >
                      <td className="p-3 font-bold text-foreground truncate max-w-[150px]">{lead.businessName}</td>
                      <td className="p-3 text-muted-foreground truncate max-w-[100px]">{lead.category || 'N/A'}</td>
                      <td className="p-3 text-muted-foreground">
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          lead.source === 'Google Maps' ? 'bg-primary/10 text-primary' : 'bg-sky-500/10 text-sky-500'
                        }`}>
                          {lead.source}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-foreground">{lead.rating ? `⭐ ${lead.rating}` : 'N/A'}</td>
                      <td className="p-3 text-muted-foreground">
                        {new Date(lead.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};

export default Dashboard;
