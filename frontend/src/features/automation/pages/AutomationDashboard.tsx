import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Play, Pause, Plus, Search, Layers, Clock, CheckCircle2, AlertCircle, 
  Sparkles, Copy, Trash2, Edit3, ArrowRight, ShieldCheck, RefreshCw, Users, Zap
} from 'lucide-react';
import { useEmailAutomation, AutomationStats, EmailSequence } from '../../../hooks/useEmailAutomation';
import EnrollLeadsModal from '../components/EnrollLeadsModal';
import { useToast } from '../../../components/Toast';

const AutomationDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { 
    getStats, getSequences, toggleSequenceStatus, duplicateSequence, 
    deleteSequence, processWorkerStep 
  } = useEmailAutomation();

  const [stats, setStats] = useState<AutomationStats | null>(null);
  const [sequences, setSequences] = useState<EmailSequence[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningWorker, setRunningWorker] = useState(false);

  // Filters & Modal
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All Statuses');
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [selectedSeqForEnroll, setSelectedSeqForEnroll] = useState<string | undefined>(undefined);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [st, seqs] = await Promise.all([
        getStats(),
        getSequences()
      ]);
      if (st) setStats(st);
      if (seqs) setSequences(seqs);
    } catch (err) {
      console.error('Failed to load automation dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleToggleStatus = async (seq: EmailSequence, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updated = await toggleSequenceStatus(seq._id);
      toast(`Sequence "${updated.title}" is now ${updated.status.toUpperCase()}`, 'success', 'Status Updated');
      loadDashboardData();
    } catch (err: any) {
      toast(err.message || 'Toggle failed', 'error', 'Error');
    }
  };

  const handleDuplicate = async (seq: EmailSequence, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await duplicateSequence(seq._id);
      toast(`Duplicated sequence "${seq.title}"`, 'success', 'Duplicated');
      loadDashboardData();
    } catch (err: any) {
      toast(err.message || 'Duplicate failed', 'error', 'Error');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete sequence and cancel active executions?')) return;
    try {
      await deleteSequence(id);
      toast('Sequence deleted.', 'success', 'Deleted');
      loadDashboardData();
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    }
  };

  const handleRunWorkerStep = async () => {
    setRunningWorker(true);
    try {
      const res = await processWorkerStep();
      if (res && res.success) {
        toast(`Automation worker processed ${res.processedCount} sequence step(s).`, 'success', 'Worker Execution Complete');
        loadDashboardData();
      }
    } catch (err: any) {
      toast(err.message || 'Worker execution failed', 'error', 'Worker Error');
    } finally {
      setRunningWorker(false);
    }
  };

  const openEnrollModal = (seqId?: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedSeqForEnroll(seqId);
    setEnrollModalOpen(true);
  };

  const filteredSequences = sequences.filter((s) => {
    const matchesStatus = selectedStatus === 'All Statuses' || s.status === selectedStatus;
    const matchesSearch = !searchTerm || s.title.toLowerCase().includes(searchTerm.toLowerCase()) || (s.category || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Email Automation & Sequence Hub</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Configure automated drip sequences, step delays, follow-up rules, and trigger-based lead outreach flows.
          </p>
        </div>

        <div className="flex gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => navigate('/automation/n8n')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <Zap size={14} className="text-primary" />
            n8n Engine Hub
          </button>

          <button
            onClick={handleRunWorkerStep}
            disabled={runningWorker}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={runningWorker ? 'animate-spin text-primary' : 'text-primary'} />
            Run Worker Step
          </button>

          <button
            onClick={() => navigate('/automation/new')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
          >
            <Plus size={15} />
            Sequence Builder
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        
        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Active Automations</span>
          <p className="text-xl font-bold text-foreground font-brand">{stats?.activeAutomations || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Paused</span>
          <p className="text-xl font-bold text-status-followup font-brand">{stats?.pausedAutomations || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Running Leads</span>
          <p className="text-xl font-bold text-primary font-brand">{stats?.runningExecutions || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Emails Waiting</span>
          <p className="text-xl font-bold text-foreground font-brand">{stats?.emailsWaiting || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Emails Sent</span>
          <p className="text-xl font-bold text-status-interested font-brand">{stats?.emailsSent || 0}</p>
        </div>

        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Success Rate</span>
          <p className="text-xl font-bold text-status-interested font-brand">{stats?.successRate || 100}%</p>
        </div>

      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row justify-between gap-3 bg-card border border-card-border p-3.5 rounded-2xl shadow-sm">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search automation sequences by title or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-card-border rounded-xl bg-background focus:outline-none"
          />
        </div>

        <div className="flex gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs p-2 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
          >
            <option value="All Statuses">All Statuses</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="draft">Draft</option>
          </select>

          <button
            onClick={() => navigate('/automation/history')}
            className="px-3.5 py-2 border border-card-border hover:bg-muted text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Clock size={14} className="text-primary" />
            Execution History
          </button>
        </div>
      </div>

      {/* Sequence Formulas Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-48 bg-card border border-card-border rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : filteredSequences.length === 0 ? (
        <div className="py-16 border border-dashed border-card-border rounded-2xl text-center space-y-3">
          <Layers size={36} className="text-muted-foreground/30 mx-auto" />
          <p className="text-xs font-bold text-foreground">No Automation Sequences Found</p>
          <button
            onClick={() => navigate('/automation/new')}
            className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-primary text-white text-xs font-bold rounded-lg shadow"
          >
            <Plus size={14} />
            Create First Sequence Formula
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredSequences.map((seq) => (
            <div
              key={seq._id}
              onClick={() => navigate(`/automation/${seq._id}`)}
              className="bg-card border border-card-border hover:border-primary/40 p-5 rounded-2xl shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4 group text-left"
            >
              <div className="space-y-2.5">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-bold text-foreground text-xs group-hover:text-primary transition-colors">
                    {seq.title}
                  </h3>
                  <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${seq.status === 'active' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-followup/10 text-status-followup border-status-followup/20'}`}>
                    {seq.status.toUpperCase()}
                  </span>
                </div>

                <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed font-medium">
                  {seq.description || 'Automated outreach sequence flow.'}
                </p>

                <div className="flex items-center gap-2 flex-wrap text-[10px] font-bold text-muted-foreground">
                  <span className="px-2 py-0.5 bg-muted/40 rounded-md">{seq.steps?.length || 0} Steps</span>
                  <span className="px-2 py-0.5 bg-muted/40 rounded-md">{seq.category}</span>
                  <span className="px-2 py-0.5 bg-muted/40 rounded-md">Trigger: {seq.triggerRule}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-card-border flex justify-between items-center text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    title="Toggle Active / Paused"
                    onClick={(e) => handleToggleStatus(seq, e)}
                    className={`p-1.5 rounded-lg transition-colors text-xs font-bold ${seq.status === 'active' ? 'text-status-interested bg-status-interested/10' : 'text-muted-foreground hover:bg-muted'}`}
                  >
                    {seq.status === 'active' ? <Pause size={13} /> : <Play size={13} />}
                  </button>

                  <button
                    title="Enroll Leads"
                    onClick={(e) => openEnrollModal(seq._id, e)}
                    className="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
                  >
                    <Users size={13} />
                  </button>

                  <button
                    title="Duplicate Sequence"
                    onClick={(e) => handleDuplicate(seq, e)}
                    className="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
                  >
                    <Copy size={13} />
                  </button>

                  <button
                    title="Delete Sequence"
                    onClick={(e) => handleDelete(seq._id, e)}
                    className="p-1.5 text-muted-foreground hover:text-status-lost hover:bg-muted rounded-lg transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>

                <span className="text-[10px] font-bold text-primary flex items-center gap-1">
                  View Flow <ArrowRight size={11} />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Enroll Leads Modal */}
      <EnrollLeadsModal
        isOpen={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        onSuccess={loadDashboardData}
        sequenceId={selectedSeqForEnroll}
      />

    </div>
  );
};

export default AutomationDashboard;
