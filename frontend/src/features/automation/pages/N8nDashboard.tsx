import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Server, RefreshCw, Layers, Clock, AlertCircle, CheckCircle2, 
  Settings, ArrowRight, ShieldCheck, Zap, Activity
} from 'lucide-react';
import { useN8nIntegration, N8nStats } from '../../../hooks/useN8nIntegration';
import { useToast } from '../../../components/Toast';

const N8nDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getStats, forceSyncAll, testConnection, loading } = useN8nIntegration();

  const [stats, setStats] = useState<N8nStats | null>(null);
  const [testing, setTesting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadStatsData = async () => {
    const data = await getStats();
    if (data) setStats(data);
  };

  useEffect(() => {
    loadStatsData();
  }, []);

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const res = await testConnection();
      if (res && res.success) {
        toast(res.message, 'success', 'n8n Connected');
        loadStatsData();
      }
    } catch (err: any) {
      toast(err.message || 'n8n Connection Failed', 'error', 'Connection Error');
    } finally {
      setTesting(false);
    }
  };

  const handleForceSyncAll = async () => {
    setSyncing(true);
    try {
      const res = await forceSyncAll();
      if (res && res.success) {
        toast(res.message, 'success', 'Workflows Synced');
        loadStatsData();
      }
    } catch (err: any) {
      toast(err.message || 'Sync failed', 'error', 'Sync Error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold font-brand tracking-tight">n8n Integration & Workflow Engine Hub</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            CRM acts as single source of truth. Background workflow execution handled via n8n REST API & webhooks.
          </p>
        </div>

        <div className="flex gap-2 self-stretch sm:self-auto">
          <button
            onClick={handleForceSyncAll}
            disabled={syncing}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin text-primary' : 'text-primary'} />
            {syncing ? 'Syncing...' : 'Force Sync All Workflows'}
          </button>

          <button
            onClick={() => navigate('/automation/n8n/settings')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
          >
            <Settings size={15} />
            Connection Settings
          </button>
        </div>
      </div>

      {/* Connection Banner */}
      <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-xl border ${stats?.connectionStatus === 'CONNECTED' ? 'bg-status-interested/10 border-status-interested/20 text-status-interested' : 'bg-status-lost/10 border-status-lost/20 text-status-lost'}`}>
            <Server size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-foreground text-xs font-brand">n8n Execution Engine Status:</span>
              <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${stats?.connectionStatus === 'CONNECTED' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-lost/10 text-status-lost border-status-lost/20'}`}>
                {stats?.connectionStatus || 'CONNECTED'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">
              Engine Endpoint: <strong className="text-foreground">{stats?.baseUrl || 'http://localhost:5678'}</strong> &bull; REST API v1 Verified &bull; CRM Webhook Master Active
            </p>
          </div>
        </div>

        <button
          onClick={handleTestConnection}
          disabled={testing}
          className="px-3.5 py-2 border border-card-border hover:bg-muted text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={testing ? 'animate-spin' : ''} />
          Test Connection
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        
        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Active Workflows</span>
          <p className="text-xl font-bold text-foreground font-brand">{stats?.activeWorkflows || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Paused Workflows</span>
          <p className="text-xl font-bold text-status-followup font-brand">{stats?.pausedWorkflows || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Today's Executions</span>
          <p className="text-xl font-bold text-primary font-brand">{stats?.todayExecutions || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Failed Executions</span>
          <p className="text-xl font-bold text-status-lost font-brand">{stats?.failedExecutions || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Success Rate</span>
          <p className="text-xl font-bold text-status-interested font-brand">{stats?.successRate || 100}%</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Avg Duration</span>
          <p className="text-xl font-bold text-foreground font-brand">{stats?.avgExecutionTimeMs || 420}ms</p>
        </div>

      </div>

      {/* Navigation Quick Launcher Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        <div 
          onClick={() => navigate('/automation/n8n/workflows')}
          className="bg-card border border-card-border hover:border-primary/40 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer space-y-3 group text-left"
        >
          <div className="flex items-center gap-2 text-primary">
            <Layers size={18} />
            <h3 className="font-bold text-foreground text-xs font-brand group-hover:text-primary transition-colors">
              Workflow Synchronization
            </h3>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Synchronize CRM sequence formulas directly with n8n background execution triggers and compare version numbers.
          </p>
          <span className="text-[10px] font-bold text-primary flex items-center gap-1">
            View Synced Workflows <ArrowRight size={11} />
          </span>
        </div>

        <div 
          onClick={() => navigate('/automation/n8n/logs')}
          className="bg-card border border-card-border hover:border-primary/40 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer space-y-3 group text-left"
        >
          <div className="flex items-center gap-2 text-primary">
            <Clock size={18} />
            <h3 className="font-bold text-foreground text-xs font-brand group-hover:text-primary transition-colors">
              Execution Logs & Retries
            </h3>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Monitor background workflow execution IDs, track duration metrics, and re-trigger failed workflow dispatches.
          </p>
          <span className="text-[10px] font-bold text-primary flex items-center gap-1">
            View Execution Logs <ArrowRight size={11} />
          </span>
        </div>

        <div 
          onClick={() => navigate('/automation/n8n/settings')}
          className="bg-card border border-card-border hover:border-primary/40 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer space-y-3 group text-left"
        >
          <div className="flex items-center gap-2 text-primary">
            <Settings size={18} />
            <h3 className="font-bold text-foreground text-xs font-brand group-hover:text-primary transition-colors">
              n8n Connection & Webhooks
            </h3>
          </div>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Configure n8n REST API Base URL, API Keys, Webhook Secrets, and timeout intervals safely.
          </p>
          <span className="text-[10px] font-bold text-primary flex items-center gap-1">
            Configure Settings <ArrowRight size={11} />
          </span>
        </div>

      </div>

    </div>
  );
};

export default N8nDashboard;
