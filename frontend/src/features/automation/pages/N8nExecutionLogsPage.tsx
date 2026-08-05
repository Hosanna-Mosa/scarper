import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Activity, ArrowLeft, RefreshCw, Play, RotateCcw, AlertTriangle, 
  CheckCircle2, Clock, XCircle, Search, Trash2, Eye, ShieldAlert, Zap, Pause, Code
} from 'lucide-react';
import { useN8nIntegration } from '../../../hooks/useN8nIntegration';
import { useToast } from '../../../components/Toast';

interface RuntimeMetrics {
  runningCount: number;
  queuedCount: number;
  completedCount: number;
  failedCount: number;
  cancelledCount: number;
  todayCount: number;
  successRate: number;
  avgDurationMs: number;
  slowestDurationMs: number;
  fastestDurationMs: number;
  topFailedWorkflows: Array<{ event: string; count: number }>;
  healthStatus: string;
  timestamp: string;
}

const N8nExecutionLogsPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { 
    getRuntimeMetrics, getExecutions, getExecutionDetails, 
    retryFailed, retryAllFailed, cancelExecution, deleteExecution, loading 
  } = useN8nIntegration();

  const [metrics, setMetrics] = useState<RuntimeMetrics | null>(null);
  const [executions, setExecutions] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [polling, setPolling] = useState<boolean>(true);
  const [selectedExecution, setSelectedExecution] = useState<any | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState<boolean>(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const m = await getRuntimeMetrics();
    if (m) setMetrics(m);

    const filterObj: any = {};
    if (statusFilter !== 'all') filterObj.status = statusFilter;
    const res = await getExecutions(filterObj);
    if (res && res.data) setExecutions(res.data);
  }, [getRuntimeMetrics, getExecutions, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // 5-second Auto Refresh Polling Loop
  useEffect(() => {
    if (!polling) return;
    const interval = setInterval(() => {
      loadData();
    }, 5000);
    return () => clearInterval(interval);
  }, [polling, loadData]);

  const handleRetry = async (id: string) => {
    setActionId(id);
    try {
      await retryFailed(id);
      toast('Re-triggered workflow execution.', 'success', 'Retry Initiated');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Retry failed', 'error', 'Retry Error');
    } finally {
      setActionId(null);
    }
  };

  const handleRetryAll = async () => {
    try {
      const res = await retryAllFailed();
      toast(`Re-triggered ${res.retriedCount || 0} failed workflow runs.`, 'success', 'Queue Retried');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Batch retry failed', 'error', 'Error');
    }
  };

  const handleCancel = async (id: string) => {
    setActionId(id);
    try {
      await cancelExecution(id);
      toast('Execution run cancelled.', 'info', 'Cancelled');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Cancel failed', 'error', 'Error');
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this execution log?')) return;
    setActionId(id);
    try {
      await deleteExecution(id);
      toast('Execution log record deleted.', 'success', 'Deleted');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    } finally {
      setActionId(null);
    }
  };

  const handleViewDetails = async (id: string) => {
    try {
      const details = await getExecutionDetails(id);
      setSelectedExecution(details);
      setDetailsModalOpen(true);
    } catch (err: any) {
      toast(err.message || 'Could not fetch details', 'error', 'Error');
    }
  };

  const filteredExecutions = executions.filter((ex) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (ex.executionId || '').toLowerCase().includes(term) ||
      (ex.event || '').toLowerCase().includes(term) ||
      (ex.workflowName || '').toLowerCase().includes(term) ||
      (ex.status || '').toLowerCase().includes(term)
    );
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
            Back to n8n Engine Hub
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary animate-pulse" />
            Automation Runtime & Execution Monitoring
          </h2>
        </div>

        <div className="flex gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => setPolling(!polling)}
            className={`px-3 py-2 border border-card-border text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm ${polling ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-muted text-muted-foreground'}`}
            title="Toggle 5-second Live Polling"
          >
            {polling ? <Pause size={13} /> : <Play size={13} />}
            {polling ? 'Live Polling (5s)' : 'Polling Paused'}
          </button>

          <button
            onClick={handleRetryAll}
            className="px-3 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <RotateCcw size={13} className="text-primary" />
            Retry All Failed
          </button>

          <button
            onClick={loadData}
            className="px-3 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            Refresh Runs
          </button>
        </div>
      </div>

      {/* Runtime Dashboard Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Running</span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold text-primary">{metrics?.runningCount || 0}</span>
            <span className="w-2 h-2 rounded-full bg-primary animate-ping" />
          </div>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Queued</span>
          <span className="text-xl font-extrabold text-foreground">{metrics?.queuedCount || 0}</span>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Completed</span>
          <span className="text-xl font-extrabold text-status-interested">{metrics?.completedCount || 0}</span>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Failed</span>
          <span className="text-xl font-extrabold text-status-lost">{metrics?.failedCount || 0}</span>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Cancelled</span>
          <span className="text-xl font-extrabold text-status-followup">{metrics?.cancelledCount || 0}</span>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Avg Duration</span>
          <span className="text-xl font-extrabold font-mono text-foreground">{metrics?.avgDurationMs || 0}<span className="text-xs font-normal">ms</span></span>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Today Runs</span>
          <span className="text-xl font-extrabold text-foreground">{metrics?.todayCount || 0}</span>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] uppercase font-bold text-muted-foreground block">Success Rate</span>
          <span className="text-xl font-extrabold text-status-interested">{metrics?.successRate || 100}%</span>
        </div>
      </div>

      {/* Controls & Search */}
      <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative flex-1 w-full">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search executions by ID, event name, or workflow..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-card-border rounded-xl bg-background focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-card-border rounded-xl bg-background font-semibold focus:outline-none cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="running">Running / Retrying</option>
            <option value="success">Completed / Success</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Executions Table */}
      <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
        {filteredExecutions.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <CheckCircle2 size={36} className="text-muted-foreground/30 mx-auto" />
            <p className="text-xs font-bold text-foreground">No Workflow Execution Logs Found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/20 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="p-3">Execution ID</th>
                  <th className="p-3">Trigger Event</th>
                  <th className="p-3">Workflow / Lead</th>
                  <th className="p-3">Started</th>
                  <th className="p-3">Duration</th>
                  <th className="p-3">Current Status</th>
                  <th className="p-3">Retries</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {filteredExecutions.map((item) => (
                  <tr key={item._id} className="hover:bg-muted/30 transition-colors font-medium">
                    <td className="p-3 font-mono text-[11px] text-foreground font-bold">
                      {item.executionId || item._id}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 text-[9px] font-bold rounded-md bg-muted/60 text-foreground border border-card-border font-mono">
                        {item.event}
                      </span>
                    </td>
                    <td className="p-3">
                      <span className="font-bold text-foreground block">{item.workflowName || item.workflowId}</span>
                      {item.leadId && (
                        <span className="text-[10px] text-muted-foreground font-semibold">
                          Lead: {typeof item.leadId === 'object' ? item.leadId.businessName : item.leadId}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-muted-foreground text-[11px]">
                      {new Date(item.startedAt || item.createdAt).toLocaleTimeString()}
                    </td>
                    <td className="p-3 font-mono text-[11px]">
                      {item.durationMs || 0}ms
                    </td>
                    <td className="p-3">
                      <span className={`px-2.5 py-0.5 text-[9px] font-bold rounded-full border ${item.status === 'success' || item.status === 'completed' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : item.status === 'failed' ? 'bg-status-lost/10 text-status-lost border-status-lost/20' : item.status === 'running' || item.status === 'retrying' ? 'bg-primary/10 text-primary border-primary/20 animate-pulse' : 'bg-status-followup/10 text-status-followup border-status-followup/20'}`}>
                        {item.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-muted-foreground">
                      {item.retryCount || 0}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleViewDetails(item._id)}
                          className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          title="View Execution Details"
                        >
                          <Eye size={13} />
                        </button>

                        {(item.status === 'failed' || item.status === 'cancelled') && (
                          <button
                            onClick={() => handleRetry(item._id)}
                            disabled={actionId === item._id}
                            className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                            title="Retry Execution Run"
                          >
                            <RotateCcw size={13} className={actionId === item._id ? 'animate-spin' : ''} />
                          </button>
                        )}

                        {(item.status === 'running' || item.status === 'retrying') && (
                          <button
                            onClick={() => handleCancel(item._id)}
                            disabled={actionId === item._id}
                            className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-status-followup transition-colors cursor-pointer"
                            title="Cancel Execution"
                          >
                            <XCircle size={13} />
                          </button>
                        )}

                        <button
                          onClick={() => handleDelete(item._id)}
                          disabled={actionId === item._id}
                          className="p-1.5 text-status-lost hover:bg-status-lost/10 rounded-lg transition-colors cursor-pointer"
                          title="Delete Record"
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

      {/* Execution Details Modal */}
      {detailsModalOpen && selectedExecution && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-2xl w-full shadow-2xl space-y-4 text-left max-h-[85vh] overflow-y-auto animate-slide-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <div>
                <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                  <Code size={16} className="text-primary" />
                  Execution Details: {selectedExecution.executionId || selectedExecution._id}
                </h3>
                <p className="text-[10px] text-muted-foreground font-mono">
                  Event: {selectedExecution.event} | Status: {selectedExecution.status} | Duration: {selectedExecution.durationMs}ms
                </p>
              </div>
              <button onClick={() => setDetailsModalOpen(false)} className="text-muted-foreground hover:text-foreground font-bold text-xs cursor-pointer">
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Error stack if failed */}
              {selectedExecution.errorDetails && (
                <div className="p-3 bg-status-lost/10 border border-status-lost/20 rounded-xl space-y-1">
                  <span className="font-bold text-status-lost flex items-center gap-1 text-[11px]">
                    <AlertTriangle size={13} />
                    Error Classification & Details:
                  </span>
                  <p className="font-mono text-[11px] text-status-lost">{selectedExecution.errorDetails}</p>
                </div>
              )}

              {/* Webhook Payload */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-muted-foreground block">Webhook Event Payload (JSON)</span>
                <pre className="p-3 bg-background border border-card-border rounded-xl text-[10px] font-mono overflow-x-auto text-foreground max-h-48">
                  {JSON.stringify(selectedExecution.webhookPayload || selectedExecution.payload || {}, null, 2)}
                </pre>
              </div>

              {/* Response Payload */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-muted-foreground block">Engine Response Payload (JSON)</span>
                <pre className="p-3 bg-background border border-card-border rounded-xl text-[10px] font-mono overflow-x-auto text-foreground max-h-48">
                  {JSON.stringify(selectedExecution.responsePayload || {}, null, 2)}
                </pre>
              </div>

              {/* Timeline Steps */}
              {selectedExecution.executionTimeline && selectedExecution.executionTimeline.length > 0 && (
                <div className="space-y-2 border-t border-card-border pt-3">
                  <span className="text-[10px] font-bold uppercase text-muted-foreground block">Execution Step Timeline</span>
                  <div className="space-y-1.5">
                    {selectedExecution.executionTimeline.map((step: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center p-2 bg-muted/20 border border-card-border rounded-lg text-[11px]">
                        <span className="font-semibold text-foreground">{step.stepName}</span>
                        <span className="font-mono text-[10px] text-muted-foreground">{step.durationMs}ms | {new Date(step.timestamp).toLocaleTimeString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-card-border flex justify-end">
              <button
                onClick={() => setDetailsModalOpen(false)}
                className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default N8nExecutionLogsPage;
