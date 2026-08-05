import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Globe, Mail, Play, AlertCircle, ExternalLink
} from 'lucide-react';
import { useEmailDiscovery, DiscoveryLeadItem } from '../../../hooks/useEmailDiscovery';
import apiClient from '../../../api/apiClient';

export const LeadDiscoveryDetailsPage: React.FC = () => {
  const { leadId } = useParams<{ leadId: string }>();
  const navigate = useNavigate();
  const { loading, runSingle } = useEmailDiscovery();

  const [lead, setLead] = useState<DiscoveryLeadItem | null>(null);
  const [fetching, setFetching] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const fetchLeadDetails = async () => {
    if (!leadId) return;
    setFetching(true);
    try {
      const res: any = await apiClient.get(`/leads/${leadId}`);
      if (res && res.data) {
        setLead(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchLeadDetails();
  }, [leadId]);

  const handleRunDiscovery = async () => {
    if (!leadId) return;
    try {
      setToast('Running email discovery crawl...');
      await runSingle(leadId);
      setToast('Email discovery completed!');
      fetchLeadDetails();
    } catch (e: any) {
      setToast(e.message || 'Discovery failed');
    }
    setTimeout(() => setToast(null), 3000);
  };

  if (fetching) {
    return (
      <div className="p-12 text-center space-y-4">
        <div className="w-8 h-8 rounded-full border-2 border-primary/20 border-t-primary animate-spin mx-auto" />
        <p className="text-xs text-muted-foreground">Loading Lead Discovery Details...</p>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="p-12 text-center space-y-4">
        <AlertCircle size={40} className="text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-foreground">Lead Not Found</h2>
        <button onClick={() => navigate('/email-discovery')} className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-lg">
          Return to Email Discovery
        </button>
      </div>
    );
  }

  const logs = lead.emailDiscoveryLog || [];
  const latestLog = logs.length > 0 ? logs[logs.length - 1] : null;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed top-5 right-5 z-50 px-4 py-3 bg-card border border-primary/30 text-primary text-xs font-bold rounded-xl shadow-xl">
          {toast}
        </div>
      )}

      {/* Navigation Header */}
      <div className="flex items-center justify-between border-b border-card-border pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/email-discovery')}
            className="p-2 bg-muted hover:bg-card-border rounded-xl text-foreground transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-xl font-brand font-bold text-foreground">{lead.businessName}</h1>
            <p className="text-xs text-muted-foreground">{lead.category} • {lead.city}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRunDiscovery}
            disabled={loading || !lead.website}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg shadow-sm hover:bg-primary-hover transition-colors disabled:opacity-40 cursor-pointer"
          >
            <Play size={14} /> Run / Retry Discovery
          </button>
        </div>
      </div>

      {/* Main Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Business Overview */}
        <div className="bg-card border border-card-border rounded-xl p-5 space-y-4 shadow-sm">
          <h3 className="font-brand font-bold text-xs uppercase tracking-wider text-muted-foreground border-b border-card-border pb-2">
            Business Information
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Business Name</span>
              <span className="font-bold text-foreground text-sm">{lead.businessName}</span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Website</span>
              {lead.website ? (
                <a href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1 font-semibold truncate">
                  <Globe size={12} className="shrink-0" />
                  <span className="truncate">{lead.website}</span>
                  <ExternalLink size={10} className="shrink-0" />
                </a>
              ) : <span className="text-muted-foreground italic">No Website</span>}
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Phone</span>
              <span className="font-mono text-foreground">{lead.phone || 'N/A'}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Current Email & Source */}
        <div className="bg-card border border-card-border rounded-xl p-5 space-y-4 shadow-sm">
          <h3 className="font-brand font-bold text-xs uppercase tracking-wider text-muted-foreground border-b border-card-border pb-2">
            Email & Source Status
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Current Email</span>
              {lead.email ? (
                <span className="font-mono font-bold text-primary text-sm break-all">{lead.email}</span>
              ) : <span className="text-rose-500 font-semibold italic">No email found</span>}
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Email Source</span>
              <span className="inline-block mt-1 px-2.5 py-1 text-xs font-bold bg-primary/10 text-primary border border-primary/20 rounded-md">
                {lead.emailSource || 'GOOGLE_MAPS'}
              </span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Source Page URL</span>
              <span className="font-mono text-muted-foreground truncate block max-w-full text-[11px] mt-0.5">
                {lead.emailDiscoverySourceUrl || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Discovery Execution Metrics */}
        <div className="bg-card border border-card-border rounded-xl p-5 space-y-4 shadow-sm">
          <h3 className="font-brand font-bold text-xs uppercase tracking-wider text-muted-foreground border-b border-card-border pb-2">
            Discovery Engine Metrics
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Status</span>
              <span className="font-bold text-foreground text-sm">{lead.emailDiscoveryStatus || 'PENDING'}</span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Attempts Count</span>
              <span className="font-semibold text-foreground">{lead.emailDiscoveryAttempts || 0}</span>
            </div>

            <div>
              <span className="text-muted-foreground block text-[11px]">Duration</span>
              <span className="font-mono text-foreground">
                {lead.emailDiscoveryDuration ? `${(lead.emailDiscoveryDuration / 1000).toFixed(2)}s` : 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Crawl Log & Candidate Emails Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Visited Pages */}
        <div className="bg-card border border-card-border rounded-xl p-5 space-y-4 shadow-sm">
          <h3 className="font-brand font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-card-border pb-2">
            <Globe size={14} className="text-primary" /> Visited Website Pages ({latestLog?.pagesVisited?.length || 0})
          </h3>

          {latestLog?.pagesVisited && latestLog.pagesVisited.length > 0 ? (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {latestLog.pagesVisited.map((pageUrl, idx) => (
                <div key={idx} className="p-2.5 bg-muted/40 border border-card-border rounded-lg text-xs font-mono flex items-center justify-between">
                  <span className="text-muted-foreground font-bold mr-2">{idx + 1}.</span>
                  <a href={pageUrl} target="_blank" rel="noreferrer" className="text-foreground hover:text-primary truncate flex-1 hover:underline">
                    {pageUrl}
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic text-center py-6">
              No pages visited yet. Run discovery to trigger web crawl.
            </p>
          )}
        </div>

        {/* Candidate Emails */}
        <div className="bg-card border border-card-border rounded-xl p-5 space-y-4 shadow-sm">
          <h3 className="font-brand font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-card-border pb-2">
            <Mail size={14} className="text-teal-500" /> Extracted Candidate Emails ({latestLog?.emailsFound?.length || 0})
          </h3>

          {latestLog?.emailsFound && latestLog.emailsFound.length > 0 ? (
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {latestLog.emailsFound.map((candidate, idx) => {
                const isChosen = candidate === lead.email;
                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded-lg border text-xs font-mono flex items-center justify-between ${
                      isChosen ? 'bg-teal-500/10 border-teal-500/30 text-teal-600 font-bold' : 'bg-muted/40 border-card-border text-foreground'
                    }`}
                  >
                    <span>{candidate}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-sans font-bold ${isChosen ? 'bg-teal-500 text-white' : 'text-muted-foreground bg-muted'}`}>
                      {isChosen ? 'CHOSEN' : 'REJECTED'}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic text-center py-6">
              No emails discovered on website yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeadDiscoveryDetailsPage;
