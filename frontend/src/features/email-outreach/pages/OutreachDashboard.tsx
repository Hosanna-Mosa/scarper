import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Mail, FileText, CheckCircle2, Bookmark, Users, Sparkles, 
  Clock, Plus, Search, Edit3, Trash2, ArrowRight, Layers
} from 'lucide-react';
import { useEmailOutreach, OutreachStats, OutreachDraft } from '../../../hooks/useEmailOutreach';
import BulkPrepModal from '../components/BulkPrepModal';
import { useToast } from '../../../components/Toast';

const OutreachDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getStats, deleteDraft, updateDraft } = useEmailOutreach();

  const [stats, setStats] = useState<OutreachStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await getStats();
      if (data) setStats(data);
    } catch (err) {
      console.error('Failed to load outreach stats', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleDeleteDraft = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this draft permanently?')) return;
    try {
      await deleteDraft(id);
      toast('Draft deleted.', 'success', 'Deleted');
      loadStats();
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    }
  };

  const handleToggleReady = async (draft: OutreachDraft, e: React.MouseEvent) => {
    e.stopPropagation();
    const newStatus = draft.status === 'ready' ? 'draft' : 'ready';
    try {
      await updateDraft(draft._id, { status: newStatus });
      toast(`Draft marked as ${newStatus.toUpperCase()}`, 'success', 'Updated');
      loadStats();
    } catch (err: any) {
      toast(err.message || 'Update failed', 'error', 'Error');
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Email Outreach & Draft Hub</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Central management workspace for reviewing, organizing, merging variables, and preparing cold emails before SMTP delivery.
          </p>
        </div>

        <div className="flex gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => navigate('/email-outreach/drafts')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl transition-all shadow-sm"
          >
            <FileText size={14} className="text-primary" />
            Draft Manager
          </button>

          <button
            onClick={() => setBulkModalOpen(true)}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
          >
            <Sparkles size={15} />
            Bulk Prepare Emails
          </button>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Draft Emails</span>
            <FileText size={14} className="text-status-followup" />
          </div>
          <p className="text-2xl font-bold text-foreground font-brand">{stats?.draftCount || 0}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Under Review / Editing</span>
        </div>

        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Recipients Ready</span>
            <Users size={14} className="text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground font-brand">{stats?.recipientsReadyCount || 0}</p>
          <span className="text-[10px] text-primary font-semibold">CRM Leads with Valid Email</span>
        </div>

        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Prepared Ready Emails</span>
            <CheckCircle2 size={14} className="text-status-interested" />
          </div>
          <p className="text-2xl font-bold text-foreground font-brand">{stats?.readyCount || 0}</p>
          <span className="text-[10px] text-status-interested font-semibold">Ready for SMTP Sprint 16</span>
        </div>

        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Prompt Formulas</span>
            <Bookmark size={14} className="text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground font-brand">{stats?.templateCount || 0}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Active Templates</span>
        </div>

      </div>

      {/* Main Grid: Recently Edited Table vs Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2 Cols): Recently Edited Drafts */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 text-left">
            <div className="flex justify-between items-center pb-2 border-b border-card-border">
              <div>
                <h3 className="text-sm font-bold text-foreground font-brand flex items-center gap-2">
                  <Clock size={15} className="text-primary" />
                  Recently Edited Outreach Copy
                </h3>
                <p className="text-[11px] text-muted-foreground">Quickly access and finalize your latest email drafts.</p>
              </div>

              <button
                onClick={() => navigate('/email-outreach/drafts')}
                className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
              >
                View all drafts
                <ArrowRight size={12} />
              </button>
            </div>

            {loading ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-muted/40 animate-pulse rounded-xl" />
                ))}
              </div>
            ) : !stats?.recentlyEdited || stats.recentlyEdited.length === 0 ? (
              <div className="py-12 border border-dashed border-card-border rounded-xl text-center space-y-3">
                <FileText size={32} className="text-muted-foreground/30 mx-auto" />
                <p className="text-xs font-bold text-foreground">No Prepared Drafts Available</p>
                <button
                  onClick={() => setBulkModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-white text-xs font-bold rounded-lg shadow"
                >
                  <Sparkles size={14} />
                  Bulk Prepare Emails Now
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {stats.recentlyEdited.map((draft) => (
                  <div
                    key={draft._id}
                    onClick={() => navigate(`/ai-email/${draft._id}`)}
                    className="p-3.5 border border-card-border hover:border-primary/40 rounded-xl bg-background hover:bg-primary/5 transition-all cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 group"
                  >
                    <div className="space-y-1 text-left">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-foreground text-xs">{draft.subject}</span>
                        <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${draft.status === 'ready' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-followup/10 text-status-followup border-status-followup/20'}`}>
                          {draft.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-1">
                        Lead: <strong className="text-foreground">{draft.businessName || draft.leadId?.businessName || 'General'}</strong> &bull; {draft.body.substring(0, 90)}...
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto opacity-80 group-hover:opacity-100">
                      <button
                        title="Toggle Status (Ready / Draft)"
                        onClick={(e) => handleToggleReady(draft, e)}
                        className={`p-1.5 rounded-lg transition-colors text-xs font-bold ${draft.status === 'ready' ? 'text-status-interested bg-status-interested/10' : 'text-muted-foreground hover:bg-card'}`}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                      <button
                        title="Delete Draft"
                        onClick={(e) => handleDeleteDraft(draft._id, e)}
                        className="p-1.5 text-muted-foreground hover:text-status-lost hover:bg-card rounded-lg transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): Quick Launcher & Navigation Shortcuts */}
        <div className="space-y-6">
          
          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-3.5 text-left border-primary/20 bg-primary/5">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground font-brand">Bulk Email Preparation</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Batch merge variables like <code className="text-primary font-mono font-bold">{`{{business_name}}`}</code> and <code className="text-primary font-mono font-bold">{`{{city}}`}</code> for selected CRM leads into ready-to-send outreach copy.
            </p>
            <button
              onClick={() => setBulkModalOpen(true)}
              className="w-full inline-flex justify-center items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow transition-all cursor-pointer"
            >
              <Sparkles size={14} />
              Launch Bulk Preparer
            </button>
          </div>

          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-3 text-left">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Outreach Navigation</h3>
            <div className="space-y-2">
              <button
                onClick={() => navigate('/email-outreach/drafts')}
                className="w-full p-2.5 border border-card-border hover:border-primary/40 rounded-xl bg-background hover:bg-primary/5 text-xs font-bold flex justify-between items-center transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <FileText size={14} className="text-primary" />
                  Draft Manager
                </span>
                <ArrowRight size={13} className="text-muted-foreground" />
              </button>

              <button
                onClick={() => navigate('/email-outreach/templates')}
                className="w-full p-2.5 border border-card-border hover:border-primary/40 rounded-xl bg-background hover:bg-primary/5 text-xs font-bold flex justify-between items-center transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Bookmark size={14} className="text-primary" />
                  Template Library
                </span>
                <ArrowRight size={13} className="text-muted-foreground" />
              </button>

              <button
                onClick={() => navigate('/email-outreach/history')}
                className="w-full p-2.5 border border-card-border hover:border-primary/40 rounded-xl bg-background hover:bg-primary/5 text-xs font-bold flex justify-between items-center transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Clock size={14} className="text-primary" />
                  Outreach Audit History
                </span>
                <ArrowRight size={13} className="text-muted-foreground" />
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* Bulk Preparation Modal */}
      <BulkPrepModal
        isOpen={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        onSuccess={loadStats}
      />

    </div>
  );
};

export default OutreachDashboard;
