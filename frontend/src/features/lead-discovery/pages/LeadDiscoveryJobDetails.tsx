import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Cpu, RotateCw, CheckCircle, X, 
  AlertCircle, FileSpreadsheet, Server 
} from 'lucide-react';
import useLeadDiscovery, { DiscoveredLead, ScraperJob, ImportSummary } from '../../../hooks/useLeadDiscovery';
import { useToast } from '../../../components/Toast';

const LeadDiscoveryJobDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { fetchJobResults, fetchHistory, importLeads } = useLeadDiscovery();

  const [job, setJob] = useState<ScraperJob | null>(null);
  const [leads, setLeads] = useState<DiscoveredLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Import Dialog State
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [mergeStrategy, setMergeStrategy] = useState<'skip' | 'merge'>('skip');
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      // 1. Fetch history jobs list to find details for this job
      const historyJobs = await fetchHistory();
      const match = historyJobs.find((j: ScraperJob) => j.jobId === id || j._id === id);
      if (match) {
        setJob(match);
        // 2. Fetch results (which queries leads)
        const leadsData = await fetchJobResults(match.jobId, match.type);
        setLeads(leadsData || []);
      } else {
        toast('Scrape job log not found in archives.', 'error', 'Error');
        navigate('/lead-discovery/history');
      }
    } catch (err) {
      toast('Failed to load scraping logs details.', 'error', 'Data Error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  // Bulk Import
  const handleBulkImport = () => {
    if (selectedIds.length === 0) {
      toast('Select at least one lead to import.', 'error', 'No Selection');
      return;
    }
    setImportSummary(null);
    setShowImportDialog(true);
  };

  const executeImport = async () => {
    setImporting(true);
    try {
      const summary = await importLeads(selectedIds, mergeStrategy);
      setImportSummary(summary);
      toast('Import completed successfully.', 'success', 'Done');
      
      // Update local leads status
      setLeads(prev => prev.map(l => selectedIds.includes(l._id) ? { ...l, isImported: true } : l));
      setSelectedIds([]);
    } catch (err) {
      toast('Failed to import selected leads.', 'error', 'Import Error');
    } finally {
      setImporting(false);
    }
  };

  // Selection
  const handleSelectRow = (leadId: string) => {
    setSelectedIds(prev => 
      prev.includes(leadId) ? prev.filter(rowId => rowId !== leadId) : [...prev, leadId]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === leads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(leads.map(l => l._id));
    }
  };

  const getDuplicateBadge = (lead: DiscoveredLead) => {
    if (lead.isImported) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-status-interested/10 text-status-interested">
          Imported
        </span>
      );
    }
    
    const isDuplicate = leads.some(r => 
      r._id !== lead._id && 
      r.isImported && 
      ((lead.phone && r.phone === lead.phone) || 
       (lead.email && r.email === lead.email))
    );

    if (isDuplicate) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-status-lost/10 text-status-lost">
          Duplicate
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-primary/10 text-primary">
        New Lead
      </span>
    );
  };

  // Generate Scraper Mock logs for visual dashboard detail
  const getLogs = (jobType: string) => {
    return [
      `[${new Date(job?.createdAt || Date.now()).toLocaleTimeString()}] INITIATED: Start crawling task on ${jobType}.`,
      `[${new Date(job?.createdAt || Date.now()).toLocaleTimeString()}] CONFIG: Params parsed. Threads limit=15, Concurrency=Enabled.`,
      `[${new Date(job?.createdAt || Date.now()).toLocaleTimeString()}] PROBE: Handshake completed with API connector.`,
      `[${new Date(job?.createdAt || Date.now()).toLocaleTimeString()}] SCRAPING: Crawling business directory lists...`,
      `[${new Date(job?.updatedAt || Date.now()).toLocaleTimeString()}] RESOLVED: Fetched ${job?.resultCount || 0} business profiles.`,
      `[${new Date(job?.updatedAt || Date.now()).toLocaleTimeString()}] SYNC: Writing leads data to database collections.`,
      `[${new Date(job?.updatedAt || Date.now()).toLocaleTimeString()}] SUCCESS: Scraper bot shutdown cleanly. Status: DONE.`
    ];
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-6 w-1/4 bg-muted rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-64 bg-card border border-card-border rounded-xl" />
          <div className="lg:col-span-2 h-64 bg-card border border-card-border rounded-xl" />
        </div>
      </div>
    );
  }

  if (!job) return null;

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* Header toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <button 
            onClick={() => navigate('/lead-discovery/history')}
            className="inline-flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer"
          >
            <ArrowLeft size={12} /> Back to History
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            {job.name}
          </h2>
          <p className="text-xs text-muted-foreground font-semibold">
            Job ID: <span className="font-mono text-foreground">{job.jobId}</span> &bull; Scraped on {new Date(job.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto text-xs">
          <button 
            onClick={loadData}
            className="p-2 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <RotateCw size={13} />
          </button>
          <button
            onClick={handleBulkImport}
            disabled={selectedIds.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-status-interested hover:bg-status-interested-hover disabled:bg-status-interested/50 text-white font-bold rounded-lg cursor-pointer transition-colors shadow-sm disabled:cursor-not-allowed w-full sm:w-auto justify-center"
          >
            <CheckCircle size={12} /> Import to CRM
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Parameters & Logs info */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Search parameters */}
          <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-3.5">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Server size={14} className="text-primary" />
              Scrape Parameters
            </h3>
            
            <div className="space-y-2.5 text-xs text-muted-foreground font-semibold">
              <div className="flex justify-between">
                <span>Provider Source:</span>
                <span className="text-foreground font-bold">{job.type === 'GoogleMaps' ? 'Google Maps' : 'JustDial'}</span>
              </div>
              <div className="flex justify-between">
                <span>Keyword/Category:</span>
                <span className="text-foreground font-bold">{job.params?.keyword || job.params?.category || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span>City Location:</span>
                <span className="text-foreground font-bold">{job.params?.city || 'India'}</span>
              </div>
              <div className="flex justify-between">
                <span>Max Results Bound:</span>
                <span className="text-foreground font-bold">{job.params?.maxResults || 50}</span>
              </div>
              <div className="flex justify-between">
                <span>Results Found:</span>
                <span className="text-foreground font-bold">{job.resultCount || 0}</span>
              </div>
            </div>
          </div>

          {/* Terminal-style log output */}
          <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-3">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Cpu size={14} className="text-sky-500" />
              Execution Logs Stream
            </h3>

            <pre className="p-3 bg-zinc-950 text-[10px] text-zinc-300 font-mono rounded-lg overflow-x-auto leading-relaxed max-h-56 space-y-1.5">
              {getLogs(job.type).map((log, index) => (
                <div key={index} className="truncate">
                  {log}
                </div>
              ))}
            </pre>
          </div>

        </div>

        {/* Right column: Results list */}
        <div className="lg:col-span-2 bg-card border border-card-border rounded-xl shadow-sm p-5 space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <FileSpreadsheet size={14} className="text-primary" />
            Discovered Leads Table
          </h3>

          {leads.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center space-y-2 border border-dashed border-card-border rounded-xl">
              <AlertCircle size={28} className="text-muted-foreground" />
              <h4 className="text-xs font-bold text-foreground">No leads data synced yet.</h4>
              <p className="text-[11px] text-muted-foreground">
                This scrape job contains 0 results matching the parameters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-card-border rounded-xl">
              <table className="w-full text-xs text-left border-collapse text-muted-foreground font-semibold">
                <thead className="bg-muted/50 border-b border-card-border text-[10px] uppercase font-bold">
                  <tr>
                    <th className="px-4 py-2.5 text-center w-10">
                      <input 
                        type="checkbox" 
                        checked={selectedIds.length === leads.length && leads.length > 0} 
                        onChange={handleSelectAll} 
                        className="rounded border-card-border text-primary focus:ring-primary"
                      />
                    </th>
                    <th className="px-4 py-2.5">Business Name</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Phone</th>
                    <th className="px-4 py-2.5">Duplicate Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border text-foreground">
                  {leads.map(lead => (
                    <tr key={lead._id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="checkbox" 
                          checked={selectedIds.includes(lead._id)} 
                          onChange={() => handleSelectRow(lead._id)}
                          className="rounded border-card-border text-primary focus:ring-primary"
                        />
                      </td>
                      <td className="px-4 py-3 font-bold max-w-[200px] truncate">{lead.businessName}</td>
                      <td className="px-4 py-3 text-[10px] uppercase tracking-wider">{lead.category || 'N/A'}</td>
                      <td className="px-4 py-3 font-medium text-muted-foreground">{lead.phone || 'N/A'}</td>
                      <td className="px-4 py-3">{getDuplicateBadge(lead)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* Import Dialog Modal */}
      {showImportDialog && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in">
          <div className="w-full max-w-md bg-card border border-card-border rounded-2xl p-6 shadow-2xl space-y-6 text-xs font-semibold animate-slide-in">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-bold text-foreground">Import Selected Discovery Leads</h3>
                <p className="text-muted-foreground">Select duplicate validation policies before pushing to active pipelines.</p>
              </div>
              <button 
                onClick={() => setShowImportDialog(false)}
                className="p-1 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {!importSummary ? (
              /* Configuration options */
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-muted-foreground block">Duplicate Conflict Strategy</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setMergeStrategy('skip')}
                      className={`py-2 px-3 border rounded-lg font-bold text-center cursor-pointer transition-colors ${
                        mergeStrategy === 'skip'
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-card-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      Skip Duplicates
                    </button>
                    <button
                      onClick={() => setMergeStrategy('merge')}
                      className={`py-2 px-3 border rounded-lg font-bold text-center cursor-pointer transition-colors ${
                        mergeStrategy === 'merge'
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-card-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      Merge New Fields
                    </button>
                  </div>
                </div>

                <button
                  onClick={executeImport}
                  disabled={importing}
                  className="w-full py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white font-bold rounded-lg cursor-pointer transition-colors text-center shadow-md flex justify-center items-center gap-1.5"
                >
                  {importing ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                      Processing Imports...
                    </>
                  ) : (
                    <>Import {selectedIds.length} Leads</>
                  )}
                </button>
              </div>
            ) : (
              /* Summary Report */
              <div className="space-y-5">
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-status-interested/10 border border-status-interested/25 p-3 rounded-lg">
                    <p className="text-[9px] font-bold text-status-interested uppercase">Imported</p>
                    <p className="text-lg font-extrabold text-status-interested">{importSummary.imported}</p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg border border-card-border">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Skipped</p>
                    <p className="text-lg font-extrabold text-foreground">{importSummary.skipped}</p>
                  </div>
                  <div className="bg-status-lost/10 border border-status-lost/25 p-3 rounded-lg">
                    <p className="text-[9px] font-bold text-status-lost uppercase">Duplicates</p>
                    <p className="text-lg font-extrabold text-status-lost">{importSummary.duplicates}</p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg border border-card-border">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Failed</p>
                    <p className="text-lg font-extrabold text-foreground">{importSummary.failed}</p>
                  </div>
                </div>

                <button
                  onClick={() => setShowImportDialog(false)}
                  className="w-full py-2 bg-muted hover:bg-card border border-card-border text-foreground font-bold rounded-lg cursor-pointer transition-colors text-center"
                >
                  Close Console
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

export default LeadDiscoveryJobDetails;
