import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Globe, RefreshCw, AlertTriangle, Play,
  XCircle, CheckCircle2, Lock, AlertOctagon
} from 'lucide-react';
import { useWebsiteAudit } from '../../../hooks/useWebsiteAudit';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

interface LeadOption {
  _id: string;
  businessName: string;
  website: string;
}

const WebsiteAudit: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const leadId = searchParams.get('leadId');

  // Custom Hook
  const { audit, loading, auditStatus, error, triggerAudit, refresh } = useWebsiteAudit(leadId);

  // Selector state for missing leadId
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState('');

  // Active tab for Internal Detailed Findings
  const [activeTab, setActiveTab] = useState<'brokenPages' | 'brokenImages' | 'brokenButtons' | 'brokenForms' | 'seoIssues' | 'missingAltTags' | 'securityIssues' | 'performanceIssues'>('brokenPages');

  // Fetch leads with website links if no leadId provided
  useEffect(() => {
    if (!leadId) {
      const fetchLeadsWithWeb = async () => {
        setLeadsLoading(true);
        try {
          const res: any = await apiClient.get('/leads', { params: { hasWebsite: 'true', limit: 100 } });
          if (res.success) {
            setLeads(res.data || []);
          }
        } catch (err) {
          console.error('Failed to load leads list', err);
        } finally {
          setLeadsLoading(false);
        }
      };
      fetchLeadsWithWeb();
    }
  }, [leadId]);

  const handleRunAudit = async () => {
    if (!leadId) return;
    try {
      const success = await triggerAudit();
      if (success) {
        toast('Website crawlers deployed in the background.', 'success', 'Audit Initiated');
      }
    } catch (err: any) {
      toast(err.message || 'Failed to start audit scan.', 'error', 'Error');
    }
  };

  const handleCopyReport = () => {
    if (!audit) return;
    navigator.clipboard.writeText(JSON.stringify(audit, null, 2));
    toast('Audit raw data copied to clipboard.', 'success', 'Copied');
  };

  const handleSelectLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedLeadId) {
      setSearchParams({ leadId: selectedLeadId });
    }
  };

  // Helper: map health score to color badge
  const getHealthScoreBadge = (score: number) => {
    if (score >= 80) {
      return {
        label: 'EXCELLENT HEALTH',
        badgeClass: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
        textClass: 'text-emerald-500',
        barClass: 'bg-emerald-500'
      };
    }
    if (score >= 60) {
      return {
        label: 'MODERATE HEALTH',
        badgeClass: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
        textClass: 'text-amber-500',
        barClass: 'bg-amber-500'
      };
    }
    if (score >= 40) {
      return {
        label: 'POOR HEALTH',
        badgeClass: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
        textClass: 'text-orange-500',
        barClass: 'bg-orange-500'
      };
    }
    return {
      label: 'CRITICAL ATTENTION',
      badgeClass: 'bg-red-500/10 text-red-500 border-red-500/20',
      textClass: 'text-red-500',
      barClass: 'bg-red-500'
    };
  };

  // 1. Selector view if no leadId provided
  if (!leadId) {
    return (
      <div className="max-w-xl mx-auto space-y-6 text-left py-12 animate-slide-in">
        <div className="bg-card border border-card-border p-8 rounded-2xl shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <Globe className="w-12 h-12 text-primary mx-auto animate-pulse" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Website Audit Center</h2>
            <p className="text-xs text-muted-foreground">Select a business profile containing a website to audit its health score, summary counts, and detailed findings.</p>
          </div>

          <form onSubmit={handleSelectLead} className="space-y-4">
            <div className="space-y-1.5 text-xs font-semibold text-muted-foreground">
              <label className="text-[10px] font-bold uppercase tracking-wider">Select Scraped Business</label>
              {leadsLoading ? (
                <div className="h-10 border border-card-border rounded-lg bg-background flex items-center justify-center text-xs">
                  <span>Querying active databases...</span>
                </div>
              ) : (
                <select
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  required
                >
                  <option value="">Choose profile...</option>
                  {leads.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.businessName} ({l.website?.replace(/(^\w+:|^)\/\//, '').substring(0, 30)})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="submit"
              disabled={!selectedLeadId}
              className="w-full inline-flex justify-center items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-xs font-semibold rounded-lg shadow transition-colors cursor-pointer"
            >
              <Play size={14} /> Open Audit Profile
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Loading state shimmers
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-10 bg-card border border-card-border rounded-xl w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-44 bg-card border border-card-border rounded-xl" />
          <div className="h-44 bg-card border border-card-border rounded-xl" />
          <div className="h-44 bg-card border border-card-border rounded-xl" />
        </div>
        <div className="h-96 bg-card border border-card-border rounded-xl" />
      </div>
    );
  }

  // 3. Error Alert panel
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-status-lost/20 bg-status-lost/5 rounded-xl text-center space-y-4 max-w-lg mx-auto">
        <AlertTriangle size={36} className="text-status-lost animate-bounce" />
        <h3 className="text-lg font-bold font-brand">Audit Report Error</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{error}</p>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/leads')}
            className="px-4 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg"
          >
            Back to Leads
          </button>
          <button
            onClick={refresh}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg shadow"
          >
            <RefreshCw size={14} /> Retry Query
          </button>
        </div>
      </div>
    );
  }

  // 4. Audit currently processing
  if (auditStatus === 'Auditing') {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-6">
        <div className="relative flex items-center justify-center w-20 h-20 mx-auto">
          <div className="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping" />
          <div className="w-16 h-16 rounded-full border-t-4 border-r-4 border-primary animate-spin" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-bold font-brand">Auditing Domain Crawls...</h3>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Crawling SSL, H1 headers, broken links, images, buttons, and performance metrics in the background. Polling for reports...
          </p>
        </div>
      </div>
    );
  }

  // 5. Audit never run or failed state
  if (auditStatus === 'NeverRun' || auditStatus === 'Failed' || !audit) {
    return (
      <div className="max-w-xl mx-auto py-12 text-left space-y-6 animate-slide-in">
        <div className="bg-card border border-card-border p-8 rounded-2xl shadow-xl text-center space-y-6">
          <Globe className="w-16 h-16 text-muted-foreground/30 mx-auto" />
          <div className="space-y-2">
            <h3 className="text-lg font-bold font-brand">Website Audit Required</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              No audit report exists for this domain. Run the scanner to inspect page layout configurations.
            </p>
          </div>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => navigate('/leads')}
              className="px-4 py-2.5 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg"
            >
              Back to Leads
            </button>
            <button
              onClick={handleRunAudit}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg shadow cursor-pointer"
            >
              <Play size={14} /> Run Initial Audit
            </button>
          </div>
        </div>
      </div>
    );
  }

  const healthScore = audit.websiteHealthScore ?? audit.auditScore ?? 0;
  const healthBadge = getHealthScoreBadge(healthScore);
  const summaryObj = audit.summary || {
    brokenPages: audit.detailedFindings?.brokenPages?.length || 0,
    brokenImages: audit.detailedFindings?.brokenImages?.length || 0,
    brokenButtons: audit.detailedFindings?.brokenButtons?.length || 0,
    brokenForms: audit.detailedFindings?.brokenForms?.length || 0,
    seoIssues: audit.detailedFindings?.seoIssues?.length || 0,
    missingAltTags: audit.detailedFindings?.missingAltTags?.length || 0,
    securityIssues: audit.detailedFindings?.securityIssues?.length || 0,
    performanceIssues: audit.detailedFindings?.performanceIssues?.length || 0
  };
  const detailed = audit.detailedFindings || {
    brokenPages: [],
    brokenImages: [],
    brokenButtons: [],
    brokenForms: [],
    seoIssues: [],
    missingAltTags: [],
    securityIssues: [],
    performanceIssues: []
  };

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* 1. Header Navigation and Basic details */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-5">
        <div className="space-y-1">
          <h2 className="text-xl font-bold font-brand tracking-tight">Website Health Audit Scan</h2>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <span>Domain: <span className="font-semibold text-foreground">{audit.domain}</span></span>
            <span>•</span>
            <span>Last Scan: <span className="font-semibold text-foreground">{new Date(audit.createdAt).toLocaleDateString()}</span></span>
          </p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={handleRunAudit}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer"
          >
            <RefreshCw size={13} /> Run Scan
          </button>
          <button 
            onClick={handleCopyReport}
            className="px-3.5 py-2 border border-card-border hover:bg-muted text-xs font-bold rounded-xl transition-all"
          >
            Copy Raw Data
          </button>
        </div>
      </div>

      {/* 2. NEW FEATURE: WEBSITE HEALTH SUMMARY CARD */}
      <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b border-card-border pb-6">
          
          {/* Health Score Ring & Gauge */}
          <div className="flex items-center gap-5">
            <div className="w-24 h-24 rounded-full border-8 border-card-border flex flex-col items-center justify-center bg-background shadow-inner shrink-0">
              <span className={`text-3xl font-extrabold font-brand ${healthBadge.textClass}`}>{healthScore}</span>
              <span className="text-[9px] text-muted-foreground font-bold">/ 100</span>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold font-brand text-foreground">Website Health Score</h3>
                <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border ${healthBadge.badgeClass}`}>
                  {healthBadge.label}
                </span>
              </div>
              <p className="text-xs text-muted-foreground max-w-md">
                Automated health index evaluating SSL security, mobile response, broken pages, link integrity, and SEO compliance.
              </p>
              
              {/* Progress Bar Track */}
              <div className="w-full max-w-sm h-2 bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-500 rounded-full ${healthBadge.barClass}`}
                  style={{ width: `${healthScore}%` }}
                />
              </div>
            </div>
          </div>

          <div className="p-3.5 bg-muted/20 border border-card-border rounded-xl text-xs space-y-1 text-left">
            <span className="font-bold text-foreground block">Customer Outreach Policy:</span>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Outbound emails & prospect templates receive <strong>Summary Counts only</strong>. Detailed findings are kept strictly internal for sales rep follow-ups.
            </p>
          </div>
        </div>

        {/* ISSUES FOUND SUMMARY GRID (Compact Badge Summary Card) */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <AlertOctagon size={14} className="text-status-lost" />
            Issues Found Summary
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            
            <div className={`p-3.5 border rounded-xl flex items-center justify-between ${summaryObj.brokenPages > 0 ? 'bg-status-lost/5 border-status-lost/20' : 'bg-background border-card-border'}`}>
              <div className="flex items-center gap-2">
                <XCircle size={15} className={summaryObj.brokenPages > 0 ? 'text-status-lost' : 'text-status-interested'} />
                <span className="text-xs font-semibold text-foreground">Broken Pages</span>
              </div>
              <span className={`text-sm font-extrabold font-brand ${summaryObj.brokenPages > 0 ? 'text-status-lost' : 'text-status-interested'}`}>{summaryObj.brokenPages}</span>
            </div>

            <div className={`p-3.5 border rounded-xl flex items-center justify-between ${summaryObj.brokenImages > 0 ? 'bg-status-lost/5 border-status-lost/20' : 'bg-background border-card-border'}`}>
              <div className="flex items-center gap-2">
                <XCircle size={15} className={summaryObj.brokenImages > 0 ? 'text-status-lost' : 'text-status-interested'} />
                <span className="text-xs font-semibold text-foreground">Broken Images</span>
              </div>
              <span className={`text-sm font-extrabold font-brand ${summaryObj.brokenImages > 0 ? 'text-status-lost' : 'text-status-interested'}`}>{summaryObj.brokenImages}</span>
            </div>

            <div className={`p-3.5 border rounded-xl flex items-center justify-between ${summaryObj.brokenButtons > 0 ? 'bg-status-lost/5 border-status-lost/20' : 'bg-background border-card-border'}`}>
              <div className="flex items-center gap-2">
                <XCircle size={15} className={summaryObj.brokenButtons > 0 ? 'text-status-lost' : 'text-status-interested'} />
                <span className="text-xs font-semibold text-foreground">Broken Buttons</span>
              </div>
              <span className={`text-sm font-extrabold font-brand ${summaryObj.brokenButtons > 0 ? 'text-status-lost' : 'text-status-interested'}`}>{summaryObj.brokenButtons}</span>
            </div>

            <div className={`p-3.5 border rounded-xl flex items-center justify-between ${summaryObj.brokenForms > 0 ? 'bg-status-lost/5 border-status-lost/20' : 'bg-background border-card-border'}`}>
              <div className="flex items-center gap-2">
                <XCircle size={15} className={summaryObj.brokenForms > 0 ? 'text-status-lost' : 'text-status-interested'} />
                <span className="text-xs font-semibold text-foreground">Broken Forms</span>
              </div>
              <span className={`text-sm font-extrabold font-brand ${summaryObj.brokenForms > 0 ? 'text-status-lost' : 'text-status-interested'}`}>{summaryObj.brokenForms}</span>
            </div>

            <div className={`p-3.5 border rounded-xl flex items-center justify-between ${summaryObj.seoIssues > 0 ? 'bg-status-lost/5 border-status-lost/20' : 'bg-background border-card-border'}`}>
              <div className="flex items-center gap-2">
                <XCircle size={15} className={summaryObj.seoIssues > 0 ? 'text-status-lost' : 'text-status-interested'} />
                <span className="text-xs font-semibold text-foreground">SEO Issues</span>
              </div>
              <span className={`text-sm font-extrabold font-brand ${summaryObj.seoIssues > 0 ? 'text-status-lost' : 'text-status-interested'}`}>{summaryObj.seoIssues}</span>
            </div>

            <div className={`p-3.5 border rounded-xl flex items-center justify-between ${summaryObj.missingAltTags > 0 ? 'bg-status-lost/5 border-status-lost/20' : 'bg-background border-card-border'}`}>
              <div className="flex items-center gap-2">
                <XCircle size={15} className={summaryObj.missingAltTags > 0 ? 'text-status-lost' : 'text-status-interested'} />
                <span className="text-xs font-semibold text-foreground">Missing ALT Tags</span>
              </div>
              <span className={`text-sm font-extrabold font-brand ${summaryObj.missingAltTags > 0 ? 'text-status-lost' : 'text-status-interested'}`}>{summaryObj.missingAltTags}</span>
            </div>

            <div className={`p-3.5 border rounded-xl flex items-center justify-between ${summaryObj.securityIssues > 0 ? 'bg-status-lost/5 border-status-lost/20' : 'bg-background border-card-border'}`}>
              <div className="flex items-center gap-2">
                <XCircle size={15} className={summaryObj.securityIssues > 0 ? 'text-status-lost' : 'text-status-interested'} />
                <span className="text-xs font-semibold text-foreground">Security Issues</span>
              </div>
              <span className={`text-sm font-extrabold font-brand ${summaryObj.securityIssues > 0 ? 'text-status-lost' : 'text-status-interested'}`}>{summaryObj.securityIssues}</span>
            </div>

            <div className={`p-3.5 border rounded-xl flex items-center justify-between ${summaryObj.performanceIssues > 0 ? 'bg-status-lost/5 border-status-lost/20' : 'bg-background border-card-border'}`}>
              <div className="flex items-center gap-2">
                <XCircle size={15} className={summaryObj.performanceIssues > 0 ? 'text-status-lost' : 'text-status-interested'} />
                <span className="text-xs font-semibold text-foreground">Performance Issues</span>
              </div>
              <span className={`text-sm font-extrabold font-brand ${summaryObj.performanceIssues > 0 ? 'text-status-lost' : 'text-status-interested'}`}>{summaryObj.performanceIssues}</span>
            </div>

          </div>
        </div>
      </div>

      {/* 3. NEW FEATURE: INTERNAL DETAILED FINDINGS SECTION (CRM ONLY) */}
      <div className="bg-card border border-card-border rounded-2xl p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-card-border pb-4">
          <div className="flex items-center gap-2">
            <Lock size={18} className="text-primary" />
            <div>
              <h3 className="text-sm font-bold font-brand text-foreground">Internal Detailed Findings</h3>
              <p className="text-[11px] text-muted-foreground font-medium">Complete technical issue breakdown available for sales rep demo calls & technical follow-ups.</p>
            </div>
          </div>
          <span className="px-2.5 py-1 text-[9px] font-bold rounded-full bg-primary/10 text-primary border border-primary/20 uppercase tracking-wider">
            CRM Internal Only
          </span>
        </div>

        {/* Tab Navigation for Issue Categories */}
        <div className="flex flex-wrap gap-1.5 border-b border-card-border pb-2 text-xs">
          <button
            onClick={() => setActiveTab('brokenPages')}
            className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer ${activeTab === 'brokenPages' ? 'bg-primary text-white shadow' : 'hover:bg-muted text-muted-foreground'}`}
          >
            Broken Pages ({detailed.brokenPages.length})
          </button>
          <button
            onClick={() => setActiveTab('brokenImages')}
            className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer ${activeTab === 'brokenImages' ? 'bg-primary text-white shadow' : 'hover:bg-muted text-muted-foreground'}`}
          >
            Broken Images ({detailed.brokenImages.length})
          </button>
          <button
            onClick={() => setActiveTab('brokenButtons')}
            className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer ${activeTab === 'brokenButtons' ? 'bg-primary text-white shadow' : 'hover:bg-muted text-muted-foreground'}`}
          >
            Broken Buttons ({detailed.brokenButtons.length})
          </button>
          <button
            onClick={() => setActiveTab('brokenForms')}
            className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer ${activeTab === 'brokenForms' ? 'bg-primary text-white shadow' : 'hover:bg-muted text-muted-foreground'}`}
          >
            Broken Forms ({detailed.brokenForms.length})
          </button>
          <button
            onClick={() => setActiveTab('seoIssues')}
            className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer ${activeTab === 'seoIssues' ? 'bg-primary text-white shadow' : 'hover:bg-muted text-muted-foreground'}`}
          >
            SEO Issues ({detailed.seoIssues.length})
          </button>
          <button
            onClick={() => setActiveTab('missingAltTags')}
            className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer ${activeTab === 'missingAltTags' ? 'bg-primary text-white shadow' : 'hover:bg-muted text-muted-foreground'}`}
          >
            Missing ALT ({detailed.missingAltTags.length})
          </button>
          <button
            onClick={() => setActiveTab('securityIssues')}
            className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer ${activeTab === 'securityIssues' ? 'bg-primary text-white shadow' : 'hover:bg-muted text-muted-foreground'}`}
          >
            Security ({detailed.securityIssues.length})
          </button>
          <button
            onClick={() => setActiveTab('performanceIssues')}
            className={`px-3 py-1.5 font-bold rounded-xl transition-all cursor-pointer ${activeTab === 'performanceIssues' ? 'bg-primary text-white shadow' : 'hover:bg-muted text-muted-foreground'}`}
          >
            Performance ({detailed.performanceIssues.length})
          </button>
        </div>

        {/* Tab Content Tables */}
        <div className="text-xs">
          
          {/* Tab 1: Broken Pages */}
          {activeTab === 'brokenPages' && (
            detailed.brokenPages.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground border border-dashed border-card-border rounded-xl">
                <CheckCircle2 size={20} className="text-status-interested mx-auto mb-1" />
                No broken pages detected during crawler sample.
              </div>
            ) : (
              <div className="overflow-x-auto border border-card-border rounded-xl divide-y divide-card-border">
                <table className="w-full text-left">
                  <thead className="bg-muted/50 font-bold uppercase text-[10px] text-muted-foreground">
                    <tr>
                      <th className="p-3">Page Path</th>
                      <th className="p-3">Full URL</th>
                      <th className="p-3">HTTP Status</th>
                      <th className="p-3">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border font-medium text-foreground">
                    {detailed.brokenPages.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="p-3 font-mono">{item.page}</td>
                        <td className="p-3 text-primary truncate max-w-xs">{item.url}</td>
                        <td className="p-3 font-bold text-status-lost">{item.status}</td>
                        <td className="p-3 text-muted-foreground">{item.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Tab 2: Broken Images */}
          {activeTab === 'brokenImages' && (
            detailed.brokenImages.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground border border-dashed border-card-border rounded-xl">
                <CheckCircle2 size={20} className="text-status-interested mx-auto mb-1" />
                No broken image links detected on homepage.
              </div>
            ) : (
              <div className="overflow-x-auto border border-card-border rounded-xl divide-y divide-card-border">
                <table className="w-full text-left">
                  <thead className="bg-muted/50 font-bold uppercase text-[10px] text-muted-foreground">
                    <tr>
                      <th className="p-3">Page</th>
                      <th className="p-3">Image Path / URL</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border font-medium text-foreground">
                    {detailed.brokenImages.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="p-3 font-mono">{item.page}</td>
                        <td className="p-3 text-primary truncate max-w-md">{item.image}</td>
                        <td className="p-3 font-bold text-status-lost">{item.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Tab 3: Broken Buttons */}
          {activeTab === 'brokenButtons' && (
            detailed.brokenButtons.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground border border-dashed border-card-border rounded-xl">
                <CheckCircle2 size={20} className="text-status-interested mx-auto mb-1" />
                No broken or unbound button actions found.
              </div>
            ) : (
              <div className="overflow-x-auto border border-card-border rounded-xl divide-y divide-card-border">
                <table className="w-full text-left">
                  <thead className="bg-muted/50 font-bold uppercase text-[10px] text-muted-foreground">
                    <tr>
                      <th className="p-3">Page</th>
                      <th className="p-3">Button Label</th>
                      <th className="p-3">Target Href</th>
                      <th className="p-3">Issue Detected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border font-medium text-foreground">
                    {detailed.brokenButtons.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="p-3 font-mono">{item.page}</td>
                        <td className="p-3 font-bold text-foreground">{item.text}</td>
                        <td className="p-3 text-muted-foreground font-mono">{item.href}</td>
                        <td className="p-3 text-status-lost font-semibold">{item.issue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Tab 4: Broken Forms */}
          {activeTab === 'brokenForms' && (
            detailed.brokenForms.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground border border-dashed border-card-border rounded-xl">
                <CheckCircle2 size={20} className="text-status-interested mx-auto mb-1" />
                No broken form attributes or missing submit buttons detected.
              </div>
            ) : (
              <div className="overflow-x-auto border border-card-border rounded-xl divide-y divide-card-border">
                <table className="w-full text-left">
                  <thead className="bg-muted/50 font-bold uppercase text-[10px] text-muted-foreground">
                    <tr>
                      <th className="p-3">Page</th>
                      <th className="p-3">Form Issue Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border font-medium text-foreground">
                    {detailed.brokenForms.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="p-3 font-mono">{item.page}</td>
                        <td className="p-3 text-status-lost font-semibold">{item.issue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Tab 5: SEO Issues */}
          {activeTab === 'seoIssues' && (
            detailed.seoIssues.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground border border-dashed border-card-border rounded-xl">
                <CheckCircle2 size={20} className="text-status-interested mx-auto mb-1" />
                All standard SEO title, meta, H1, and canonical tags are configured properly.
              </div>
            ) : (
              <div className="overflow-x-auto border border-card-border rounded-xl divide-y divide-card-border">
                <table className="w-full text-left">
                  <thead className="bg-muted/50 font-bold uppercase text-[10px] text-muted-foreground">
                    <tr>
                      <th className="p-3">Page</th>
                      <th className="p-3">SEO Deficit Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border font-medium text-foreground">
                    {detailed.seoIssues.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="p-3 font-mono">{item.page}</td>
                        <td className="p-3 text-status-lost font-semibold">{item.issue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Tab 6: Missing ALT Tags */}
          {activeTab === 'missingAltTags' && (
            detailed.missingAltTags.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground border border-dashed border-card-border rounded-xl">
                <CheckCircle2 size={20} className="text-status-interested mx-auto mb-1" />
                All layout images contain valid ALT attributes.
              </div>
            ) : (
              <div className="overflow-x-auto border border-card-border rounded-xl divide-y divide-card-border">
                <table className="w-full text-left">
                  <thead className="bg-muted/50 font-bold uppercase text-[10px] text-muted-foreground">
                    <tr>
                      <th className="p-3">Page</th>
                      <th className="p-3">Image Source Path</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border font-medium text-foreground">
                    {detailed.missingAltTags.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="p-3 font-mono">{item.page}</td>
                        <td className="p-3 text-primary truncate max-w-lg font-mono">{item.image}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Tab 7: Security Issues */}
          {activeTab === 'securityIssues' && (
            detailed.securityIssues.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground border border-dashed border-card-border rounded-xl">
                <CheckCircle2 size={20} className="text-status-interested mx-auto mb-1" />
                SSL certificate and all security headers (HSTS, CSP, X-Frame) are valid.
              </div>
            ) : (
              <div className="overflow-x-auto border border-card-border rounded-xl divide-y divide-card-border">
                <table className="w-full text-left">
                  <thead className="bg-muted/50 font-bold uppercase text-[10px] text-muted-foreground">
                    <tr>
                      <th className="p-3">Security Vulnerability Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border font-medium text-foreground">
                    {detailed.securityIssues.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="p-3 text-status-lost font-semibold">{item.issue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Tab 8: Performance Issues */}
          {activeTab === 'performanceIssues' && (
            detailed.performanceIssues.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground border border-dashed border-card-border rounded-xl">
                <CheckCircle2 size={20} className="text-status-interested mx-auto mb-1" />
                Fast load speed (&lt; 3 seconds) and page payload within normal thresholds.
              </div>
            ) : (
              <div className="overflow-x-auto border border-card-border rounded-xl divide-y divide-card-border">
                <table className="w-full text-left">
                  <thead className="bg-muted/50 font-bold uppercase text-[10px] text-muted-foreground">
                    <tr>
                      <th className="p-3">Performance Deficit Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-card-border font-medium text-foreground">
                    {detailed.performanceIssues.map((item, idx) => (
                      <tr key={idx} className="hover:bg-muted/20">
                        <td className="p-3 text-status-lost font-semibold">{item.issue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          )}

        </div>
      </div>

    </div>
  );
};

export default WebsiteAudit;
