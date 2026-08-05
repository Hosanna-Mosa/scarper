import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Layers, ArrowLeft, RefreshCw, Copy, Check, ShieldCheck, Download, Upload, 
  Play, Pause, Plus, Trash2, Eye, Search, MoreVertical, Edit3, Activity
} from 'lucide-react';
import { useN8nIntegration, N8nWorkflowSync } from '../../../hooks/useN8nIntegration';
import { useToast } from '../../../components/Toast';

const N8nWorkflowsPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { 
    getSyncedWorkflows, syncWorkflow, forceSyncAll, activateWorkflow, deactivateWorkflow, 
    importWorkflow, exportWorkflow, duplicateWorkflow, deleteWorkflow, loading 
  } = useN8nIntegration();

  const [syncedWorkflows, setSyncedWorkflows] = useState<N8nWorkflowSync[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Import Modal State
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [n8nWorkflowId, setN8nWorkflowId] = useState('');
  const [customWorkflowName, setCustomWorkflowName] = useState('');
  const [importing, setImporting] = useState(false);

  const loadWorkflows = async () => {
    const data = await getSyncedWorkflows();
    setSyncedWorkflows(data);
  };

  useEffect(() => {
    loadWorkflows();
  }, []);

  const handleCopyWebhook = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast('Webhook URL copied to clipboard.', 'info', 'Copied');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSyncSingle = async (seqId: string, mappingId: string) => {
    setActionId(mappingId);
    try {
      const res = await syncWorkflow(seqId || mappingId);
      if (res) {
        toast(`Synchronized "${res.workflowName}" to n8n engine.`, 'success', 'Synced');
        loadWorkflows();
      }
    } catch (err: any) {
      toast(err.message || 'Sync failed', 'error', 'Sync Error');
    } finally {
      setActionId(null);
    }
  };

  const handleToggleStatus = async (item: N8nWorkflowSync) => {
    setActionId(item._id);
    try {
      if (item.status === 'synced' || item.status === 'active' as any) {
        await deactivateWorkflow(item._id);
        toast(`Deactivated "${item.workflowName}".`, 'info', 'Deactivated');
      } else {
        await activateWorkflow(item._id);
        toast(`Activated "${item.workflowName}".`, 'success', 'Activated');
      }
      loadWorkflows();
    } catch (err: any) {
      toast(err.message || 'Status toggle failed', 'error', 'Error');
    } finally {
      setActionId(null);
    }
  };

  const handleExport = async (id: string) => {
    setActionId(id);
    try {
      const res = await exportWorkflow(id);
      if (res) {
        toast(`Exported "${res.workflowName}" to n8n engine.`, 'success', 'Exported');
        loadWorkflows();
      }
    } catch (err: any) {
      toast(err.message || 'Export failed', 'error', 'Export Error');
    } finally {
      setActionId(null);
    }
  };

  const handleDuplicate = async (id: string) => {
    setActionId(id);
    try {
      const res = await duplicateWorkflow(id);
      if (res) {
        toast(`Duplicated workflow "${res.workflowName}".`, 'success', 'Duplicated');
        loadWorkflows();
      }
    } catch (err: any) {
      toast(err.message || 'Duplicate failed', 'error', 'Error');
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this workflow mapping?')) return;
    setActionId(id);
    try {
      await deleteWorkflow(id);
      toast('Workflow mapping deleted.', 'success', 'Deleted');
      loadWorkflows();
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    } finally {
      setActionId(null);
    }
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!n8nWorkflowId.trim()) return;
    setImporting(true);
    try {
      const res = await importWorkflow(n8nWorkflowId.trim(), customWorkflowName.trim());
      if (res) {
        toast(`Imported workflow "${res.workflowName}" from n8n.`, 'success', 'Import Successful');
        setImportModalOpen(false);
        setN8nWorkflowId('');
        setCustomWorkflowName('');
        loadWorkflows();
      }
    } catch (err: any) {
      toast(err.message || 'Import failed', 'error', 'Import Error');
    } finally {
      setImporting(false);
    }
  };

  const filteredWorkflows = syncedWorkflows.filter((w) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return w.workflowName.toLowerCase().includes(term) || (w.n8nWorkflowId || '').toLowerCase().includes(term);
  });

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/automation/n8n')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to n8n Dashboard
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            Workflow Synchronization & Health Hub
          </h2>
        </div>

        <div className="flex gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => setImportModalOpen(true)}
            className="px-3 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Download size={14} className="text-primary" />
            Import n8n Workflow
          </button>

          <button
            onClick={loadWorkflows}
            className="px-3 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Sync All Statuses
          </button>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search synced workflows by name or n8n workflow ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-card-border rounded-xl bg-background focus:outline-none"
          />
        </div>
      </div>

      {/* Datatable */}
      <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-muted/40 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : filteredWorkflows.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <ShieldCheck size={36} className="text-muted-foreground/30 mx-auto" />
            <p className="text-xs font-bold text-foreground">No Synced Workflows Available</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/20 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="p-3">Workflow Name</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">CRM vs n8n Version</th>
                  <th className="p-3">Health Status</th>
                  <th className="p-3">Webhook Endpoint URL</th>
                  <th className="p-3">Executions</th>
                  <th className="p-3">Last Sync</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {filteredWorkflows.map((item) => (
                  <tr key={item._id} className="hover:bg-muted/30 transition-colors font-medium">
                    <td className="p-3">
                      <span className="font-bold text-foreground block">{item.workflowName}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">ID: {item.n8nWorkflowId}</span>
                    </td>
                    <td className="p-3 font-semibold text-foreground text-[11px]">
                      {(item as any).category || 'General'}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${item.status === 'synced' || item.status === 'active' as any ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-followup/10 text-status-followup border-status-followup/20'}`}>
                        {item.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-muted-foreground">
                      v{item.crmVersion} (CRM) / v{item.n8nVersion} (n8n)
                    </td>
                    <td className="p-3">
                      <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border ${item.healthStatus === 'healthy' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-followup/10 text-status-followup border-status-followup/20'}`}>
                        {item.healthStatus.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1.5">
                        <code className="text-[10px] bg-muted/40 p-1.5 rounded-md font-mono text-muted-foreground line-clamp-1 max-w-[180px]">
                          {item.webhookUrl}
                        </code>
                        <button
                          onClick={() => handleCopyWebhook(item.webhookUrl, item._id)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-md transition-colors cursor-pointer"
                          title="Copy Webhook URL"
                        >
                          {copiedId === item._id ? <Check size={13} className="text-status-interested" /> : <Copy size={13} />}
                        </button>
                      </div>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-foreground font-bold">
                      {(item as any).executionCount || 0}
                    </td>
                    <td className="p-3 text-muted-foreground text-[11px]">
                      {new Date(item.lastSyncAt).toLocaleString()}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleToggleStatus(item)}
                          disabled={actionId === item._id}
                          className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          title={item.status === 'synced' || item.status === 'active' as any ? 'Deactivate' : 'Activate'}
                        >
                          {item.status === 'synced' || item.status === 'active' as any ? <Pause size={13} /> : <Play size={13} />}
                        </button>

                        <button
                          onClick={() => handleExport(item._id)}
                          disabled={actionId === item._id}
                          className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                          title="Export to n8n"
                        >
                          <Upload size={13} />
                        </button>

                        <button
                          onClick={() => handleDuplicate(item._id)}
                          disabled={actionId === item._id}
                          className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          title="Duplicate Workflow"
                        >
                          <Copy size={13} />
                        </button>

                        <button
                          onClick={() => handleSyncSingle(item.sequenceId?._id || item.sequenceId, item._id)}
                          disabled={actionId === item._id}
                          className="px-2.5 py-1 bg-primary hover:bg-primary-hover text-white text-[10px] font-bold rounded-lg shadow cursor-pointer flex items-center gap-1"
                        >
                          <RefreshCw size={11} className={actionId === item._id ? 'animate-spin' : ''} />
                          Sync
                        </button>

                        <button
                          onClick={() => handleDelete(item._id)}
                          disabled={actionId === item._id}
                          className="p-1.5 text-status-lost hover:bg-status-lost/10 rounded-lg transition-colors cursor-pointer"
                          title="Delete Mapping"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Import n8n Workflow Modal */}
      {importModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 text-left animate-slide-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                <Download size={16} className="text-primary" />
                Import Existing n8n Workflow
              </h3>
              <button onClick={() => setImportModalOpen(false)} className="text-muted-foreground hover:text-foreground font-bold text-xs cursor-pointer">
                ✕
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">n8n Workflow ID *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. n8n_wf_discovery_001 or 12"
                  value={n8nWorkflowId}
                  onChange={(e) => setN8nWorkflowId(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-xl bg-background font-mono text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Custom Workflow Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Imported Discovery Workflow"
                  value={customWorkflowName}
                  onChange={(e) => setCustomWorkflowName(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-xl bg-background text-xs focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-card-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 border border-card-border hover:bg-muted text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={importing}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Download size={14} />
                  {importing ? 'Importing...' : 'Import to CRM'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default N8nWorkflowsPage;
