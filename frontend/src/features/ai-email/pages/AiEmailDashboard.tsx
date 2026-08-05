import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, FileText, Bookmark, Clock, Plus, Search, 
  Trash2, Copy, ExternalLink, Filter, Layers, RefreshCw, Star
} from 'lucide-react';
import { useAiEmail, EmailDraft, AiEmailStats } from '../../../hooks/useAiEmail';
import { useEmailTemplates } from '../../../hooks/useEmailTemplates';
import { useToast } from '../../../components/Toast';

const AiEmailDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getStats, getDrafts, deleteDraft, saveDraft } = useAiEmail();
  const { templates, fetchTemplates } = useEmailTemplates();

  const [stats, setStats] = useState<AiEmailStats | null>(null);
  const [drafts, setDrafts] = useState<EmailDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTone, setSelectedTone] = useState('');

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [s, d] = await Promise.all([
        getStats(),
        getDrafts({ limit: 20 }),
        fetchTemplates()
      ]);
      if (s) setStats(s);
      setDrafts(d || []);
    } catch (err) {
      console.error('Failed to load AI Email Dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleDeleteDraft = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this draft permanently?')) return;
    try {
      await deleteDraft(id);
      toast('Draft deleted successfully.', 'success', 'Deleted');
      setDrafts((prev) => prev.filter((d) => d._id !== id));
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    }
  };

  const handleDuplicateDraft = async (draft: EmailDraft, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const duplicated = await saveDraft({
        leadId: draft.leadId?._id || draft.leadId,
        subject: `${draft.subject} (Copy)`,
        body: draft.body,
        tone: draft.tone,
        length: draft.length,
        language: draft.language,
        provider: draft.provider,
        model: draft.model,
        status: 'draft',
        metadata: draft.metadata
      });
      if (duplicated) {
        toast('Draft duplicated successfully.', 'success', 'Duplicated');
        loadDashboardData();
      }
    } catch (err: any) {
      toast(err.message || 'Duplication failed', 'error', 'Error');
    }
  };

  const filteredDrafts = drafts.filter((d) => {
    const matchesSearch = !searchTerm || 
      d.subject.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (d.metadata?.businessName || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTone = !selectedTone || d.tone === selectedTone;
    return matchesSearch && matchesTone;
  });

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary animate-pulse" />
            <h2 className="text-xl font-bold font-brand tracking-tight">AI Email Generation Center</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Craft personalized B2B cold outreach emails using AI qualification data, audit metrics, and custom prompt templates.
          </p>
        </div>

        <div className="flex gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => navigate('/templates')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm"
          >
            <Bookmark size={14} className="text-primary" />
            Prompt Templates
          </button>

          <button
            onClick={() => navigate('/ai-email/new')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
          >
            <Plus size={15} />
            Generate New Email
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Total Generated</span>
            <Sparkles size={14} className="text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground font-brand">{stats?.totalGenerated || drafts.length}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">AI Generated Copies</span>
        </div>

        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Active Drafts</span>
            <FileText size={14} className="text-status-followup" />
          </div>
          <p className="text-2xl font-bold text-foreground font-brand">{stats?.totalDrafts || drafts.filter(d => d.status === 'draft').length}</p>
          <span className="text-[10px] text-status-followup font-semibold">Ready for Review</span>
        </div>

        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Favorite Drafts</span>
            <Star size={14} className="text-status-interested fill-status-interested/20" />
          </div>
          <p className="text-2xl font-bold text-foreground font-brand">{stats?.totalFavorites || drafts.filter(d => d.status === 'favorite').length}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Starred Templates</span>
        </div>

        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <div className="flex justify-between items-center text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Prompt Templates</span>
            <Layers size={14} className="text-primary" />
          </div>
          <p className="text-2xl font-bold text-foreground font-brand">{templates.length}</p>
          <span className="text-[10px] text-muted-foreground font-semibold">Available Standard Formulas</span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column (2 Cols): Drafts History Table */}
        <div className="lg:col-span-2 space-y-4">
          
          <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm space-y-4">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="text-sm font-bold text-foreground font-brand flex items-center gap-2">
                  <Clock size={15} className="text-primary" />
                  Recent Email Drafts & History
                </h3>
                <p className="text-[11px] text-muted-foreground">Manage and edit your saved AI outreach copy.</p>
              </div>

              <div className="flex gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-48">
                  <Search size={13} className="absolute left-2.5 top-2.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search subject or lead..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-card-border rounded-lg bg-background focus:outline-none"
                  />
                </div>

                <select
                  value={selectedTone}
                  onChange={(e) => setSelectedTone(e.target.value)}
                  className="text-xs p-1.5 border border-card-border rounded-lg bg-background text-muted-foreground focus:outline-none"
                >
                  <option value="">All Tones</option>
                  <option value="Cold Outreach">Cold Outreach</option>
                  <option value="Professional">Professional</option>
                  <option value="Warm Follow-up">Warm Follow-up</option>
                  <option value="Sales">Sales</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3 py-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 bg-muted/40 animate-pulse rounded-xl" />
                ))}
              </div>
            ) : filteredDrafts.length === 0 ? (
              <div className="py-12 border border-dashed border-card-border rounded-xl text-center space-y-3">
                <FileText size={32} className="text-muted-foreground/30 mx-auto" />
                <div>
                  <p className="text-xs font-bold text-foreground">No Generated Drafts Found</p>
                  <p className="text-[11px] text-muted-foreground">Click below to generate your first AI outreach email.</p>
                </div>
                <button
                  onClick={() => navigate('/ai-email/new')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-white text-xs font-bold rounded-lg shadow cursor-pointer"
                >
                  <Plus size={14} />
                  Generate Email Now
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredDrafts.map((draft) => (
                  <div
                    key={draft._id}
                    onClick={() => navigate(`/ai-email/${draft._id}`)}
                    className="p-3.5 border border-card-border hover:border-primary/40 rounded-xl bg-background hover:bg-primary/5 transition-all cursor-pointer flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 group"
                  >
                    <div className="space-y-1 text-left">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-foreground text-xs">{draft.subject}</span>
                        <span className="px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 text-[9px] font-bold rounded-full">
                          {draft.tone}
                        </span>
                        <span className="px-2 py-0.5 bg-muted text-muted-foreground text-[9px] font-semibold rounded-full">
                          {draft.language}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-1 font-normal">
                        Lead: <strong className="text-foreground font-semibold">{draft.metadata?.businessName || draft.leadId?.businessName || 'General Outreach'}</strong> &bull; {draft.body.substring(0, 90)}...
                      </p>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto opacity-80 group-hover:opacity-100">
                      <button
                        title="Duplicate Draft"
                        onClick={(e) => handleDuplicateDraft(draft, e)}
                        className="p-1.5 text-muted-foreground hover:text-primary hover:bg-card rounded-lg transition-colors"
                      >
                        <Copy size={13} />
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

        {/* Right Column (1 Col): Favorite Templates & Quick Generate Launcher */}
        <div className="space-y-6">
          
          {/* Quick Generate Launcher */}
          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-3.5 text-left border-primary/20 bg-primary/5">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-primary" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground font-brand">Quick Generator</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Generate cold emails in seconds by selecting a lead from your CRM database.
            </p>
            <button
              onClick={() => navigate('/ai-email/new')}
              className="w-full inline-flex justify-center items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow transition-all cursor-pointer"
            >
              <Plus size={14} />
              Launch Workstation
            </button>
          </div>

          {/* Favorite Prompt Templates */}
          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 text-left">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Bookmark size={14} className="text-primary" />
                Featured Templates
              </h3>
              <button
                onClick={() => navigate('/templates')}
                className="text-[11px] font-bold text-primary hover:underline"
              >
                View all
              </button>
            </div>

            <div className="space-y-2.5">
              {templates.slice(0, 3).map((tmpl) => (
                <div
                  key={tmpl._id}
                  onClick={() => navigate(`/ai-email/new?templateId=${tmpl._id}`)}
                  className="p-3 border border-card-border hover:border-primary/40 rounded-xl bg-background hover:bg-primary/5 transition-all cursor-pointer space-y-1"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-foreground text-xs">{tmpl.title}</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 bg-muted rounded text-muted-foreground">
                      {tmpl.category}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground line-clamp-2 leading-relaxed">
                    {tmpl.subjectPattern}
                  </p>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default AiEmailDashboard;
