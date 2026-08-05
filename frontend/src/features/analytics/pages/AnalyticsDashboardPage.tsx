import React, { useEffect, useState } from 'react';
import { 
  BarChart3, TrendingUp, Download, RefreshCw, Users, Sparkles, 
  DollarSign, Filter
} from 'lucide-react';
import { useExecutiveAnalytics, ExecutiveAnalyticsData } from '../../../hooks/useExecutiveAnalytics';
import { useToast } from '../../../components/Toast';

const AnalyticsDashboardPage: React.FC = () => {
  const { toast } = useToast();
  const { getDashboardAnalytics, downloadReport, loading } = useExecutiveAnalytics();

  // State
  const [timeframe, setTimeframe] = useState<string>('30d');
  const [activeTab, setActiveTab] = useState<'overview' | 'leads' | 'sales' | 'email' | 'ai' | 'workflows'>('overview');
  const [analytics, setAnalytics] = useState<ExecutiveAnalyticsData | null>(null);

  const loadAnalytics = async () => {
    try {
      const data = await getDashboardAnalytics(timeframe);
      setAnalytics(data);
    } catch (err: any) {
      toast(err.message || 'Failed to load analytics', 'error', 'Error');
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, [timeframe]);

  const handleDownload = async (format: 'csv' | 'json') => {
    try {
      await downloadReport(format);
      toast(`Exporting executive report as ${format.toUpperCase()}...`, 'success', 'Report Exported');
    } catch (err: any) {
      toast(err.message || 'Export failed', 'error', 'Error');
    }
  };

  const k = analytics?.kpis;

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary animate-pulse" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Executive BI & Analytics Dashboard</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Centralized business intelligence across Leads, Sales, Email Campaigns, AI Intelligence, and Workflows.
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          {/* Timeframe Selector */}
          <div className="flex items-center gap-1 bg-card border border-card-border p-1 rounded-xl text-xs font-bold">
            {['today', '7d', '30d', 'quarter'].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-lg uppercase transition-all cursor-pointer ${
                  timeframe === tf ? 'bg-primary text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Export Dropdown */}
          <button
            onClick={() => handleDownload('csv')}
            className="px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-primary/20 flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            Export CSV
          </button>

          <button
            onClick={loadAnalytics}
            className="p-2 bg-card border border-card-border hover:bg-muted rounded-xl transition-all"
            title="Refresh Analytics"
          >
            <RefreshCw size={15} className={`text-muted-foreground ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 14 Core Executive KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 text-left">
        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Total Leads</span>
          <p className="text-base font-bold font-brand text-foreground">{k?.totalLeads || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Qualified Leads</span>
          <p className="text-base font-bold font-brand text-status-interested">{k?.qualifiedLeads || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Hot Leads</span>
          <p className="text-base font-bold font-brand text-amber-500">{k?.hotLeads || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Deals Won</span>
          <p className="text-base font-bold font-brand text-status-interested">{k?.dealsWon || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Pipeline Value</span>
          <p className="text-base font-bold font-brand text-primary">₹{(k?.pipelineValue || 0).toLocaleString()}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Forecast Revenue</span>
          <p className="text-base font-bold font-brand text-amber-500">₹{(k?.forecastValue || 0).toLocaleString()}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Realized Revenue</span>
          <p className="text-base font-bold font-brand text-status-interested">₹{(k?.revenue || 0).toLocaleString()}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Emails Sent</span>
          <p className="text-base font-bold font-brand text-blue-500">{k?.emailsSent || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Reply Rate</span>
          <p className="text-base font-bold font-brand text-primary">{k?.replyRate || 0}%</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Meetings Scheduled</span>
          <p className="text-base font-bold font-brand text-purple-500">{k?.meetingsScheduled || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">AI Emails Gen</span>
          <p className="text-base font-bold font-brand text-indigo-500">{k?.aiEmailsGenerated || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Workflows</span>
          <p className="text-base font-bold font-brand text-foreground">{k?.workflowExecutions || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Automation Success</span>
          <p className="text-base font-bold font-brand text-status-interested">{k?.automationSuccessRate || 0}%</p>
        </div>

        <div className="bg-card border border-card-border p-3 rounded-2xl shadow-sm">
          <span className="text-[9px] font-bold uppercase text-muted-foreground block mb-0.5">Deals Lost</span>
          <p className="text-base font-bold font-brand text-status-lost">{k?.dealsLost || 0}</p>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex border-b border-card-border gap-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'overview' ? 'border-b-2 border-primary text-primary font-brand' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <BarChart3 size={15} /> Executive Overview
        </button>

        <button
          onClick={() => setActiveTab('leads')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'leads' ? 'border-b-2 border-primary text-primary font-brand' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Users size={15} /> Lead Funnel & Sources
        </button>

        <button
          onClick={() => setActiveTab('sales')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'sales' ? 'border-b-2 border-primary text-primary font-brand' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <TrendingUp size={15} /> Revenue Trajectory
        </button>

        <button
          onClick={() => setActiveTab('ai')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'ai' ? 'border-b-2 border-primary text-primary font-brand' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sparkles size={15} /> AI Intelligence Breakdown
        </button>
      </div>

      {/* TAB 1: EXECUTIVE OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          
          {/* Revenue & Pipeline Trajectory */}
          <div className="bg-card border border-card-border p-5 rounded-2xl space-y-4 shadow-sm">
            <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
              <TrendingUp className="text-primary" size={16} /> Revenue Growth Trajectory
            </h3>
            <div className="space-y-3">
              {(analytics?.revenueTrajectory || []).map((row) => (
                <div key={row.month} className="space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="text-foreground">{row.month}</span>
                    <span className="text-primary font-mono">₹{row.revenue.toLocaleString()}</span>
                  </div>
                  <div className="w-full bg-muted/40 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(100, (row.revenue / 100000) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Lead Conversion Funnel */}
          <div className="bg-card border border-card-border p-5 rounded-2xl space-y-4 shadow-sm">
            <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
              <Filter className="text-primary" size={16} /> Lead Conversion Funnel
            </h3>
            <div className="space-y-2.5">
              {(analytics?.leadFunnel || []).map((f, idx) => (
                <div key={f.stage} className="p-2.5 bg-background border border-card-border rounded-xl flex justify-between items-center">
                  <span className="font-bold text-foreground">{f.stage}</span>
                  <span className="px-2.5 py-0.5 text-[11px] font-bold bg-primary/10 text-primary rounded-full font-mono">
                    {f.count} leads
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: LEAD SOURCES & FUNNEL */}
      {activeTab === 'leads' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="bg-card border border-card-border p-5 rounded-2xl space-y-3 shadow-sm">
            <span className="text-[10px] font-bold uppercase text-muted-foreground block">Google Maps Scraper</span>
            <p className="text-2xl font-bold font-brand text-primary">{analytics?.leadSources?.GoogleMaps || 0}</p>
            <p className="text-[10px] text-muted-foreground">Automated location discovery leads</p>
          </div>

          <div className="bg-card border border-card-border p-5 rounded-2xl space-y-3 shadow-sm">
            <span className="text-[10px] font-bold uppercase text-muted-foreground block">JustDial Scraper</span>
            <p className="text-2xl font-bold font-brand text-amber-500">{analytics?.leadSources?.JustDial || 0}</p>
            <p className="text-[10px] text-muted-foreground">Local business directory leads</p>
          </div>

          <div className="bg-card border border-card-border p-5 rounded-2xl space-y-3 shadow-sm">
            <span className="text-[10px] font-bold uppercase text-muted-foreground block">Manual & CSV Imports</span>
            <p className="text-2xl font-bold font-brand text-blue-500">{analytics?.leadSources?.ManualImport || 0}</p>
            <p className="text-[10px] text-muted-foreground">Direct imported lead records</p>
          </div>
        </div>
      )}

      {/* TAB 3: REVENUE TRAJECTORY */}
      {activeTab === 'sales' && (
        <div className="bg-card border border-card-border p-6 rounded-2xl space-y-4 text-xs shadow-sm">
          <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
            <DollarSign className="text-primary" size={16} /> Sales & Pipeline Revenue Breakdown
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-background border border-card-border rounded-xl space-y-1">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">Pipeline Value</span>
              <p className="text-2xl font-bold font-brand text-primary">₹{(k?.pipelineValue || 0).toLocaleString()}</p>
            </div>
            <div className="p-4 bg-background border border-card-border rounded-xl space-y-1">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">Forecast Revenue</span>
              <p className="text-2xl font-bold font-brand text-amber-500">₹{(k?.forecastValue || 0).toLocaleString()}</p>
            </div>
            <div className="p-4 bg-background border border-card-border rounded-xl space-y-1">
              <span className="text-[10px] font-bold uppercase text-muted-foreground">Realized Won Revenue</span>
              <p className="text-2xl font-bold font-brand text-status-interested">₹{(k?.revenue || 0).toLocaleString()}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AI INTELLIGENCE BREAKDOWN */}
      {activeTab === 'ai' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="bg-card border border-card-border p-5 rounded-2xl space-y-2 shadow-sm text-center">
            <span className="text-[10px] font-bold uppercase text-status-interested block">HOT Opportunities</span>
            <p className="text-3xl font-bold font-brand text-status-interested">{analytics?.aiScores?.HOT || 0}</p>
          </div>
          <div className="bg-card border border-card-border p-5 rounded-2xl space-y-2 shadow-sm text-center">
            <span className="text-[10px] font-bold uppercase text-amber-500 block">WARM Opportunities</span>
            <p className="text-3xl font-bold font-brand text-amber-500">{analytics?.aiScores?.WARM || 0}</p>
          </div>
          <div className="bg-card border border-card-border p-5 rounded-2xl space-y-2 shadow-sm text-center">
            <span className="text-[10px] font-bold uppercase text-muted-foreground block">COLD Opportunities</span>
            <p className="text-3xl font-bold font-brand text-muted-foreground">{analytics?.aiScores?.COLD || 0}</p>
          </div>
        </div>
      )}

    </div>
  );
};

export default AnalyticsDashboardPage;
