import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, Search, Filter, CheckCircle2, Archive, Trash2, 
  Edit3, Plus, ArrowLeft, CheckSquare, Square, ChevronLeft, ChevronRight, X, Sparkles, Copy
} from 'lucide-react';
import { useEmailOutreach, OutreachDraft } from '../../../hooks/useEmailOutreach';
import BulkPrepModal from '../components/BulkPrepModal';
import { useToast } from '../../../components/Toast';

const STATUS_OPTIONS = ['All Statuses', 'draft', 'ready', 'archived'];

const DraftManagerPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getDrafts, updateDraft, deleteDraft, bulkAction } = useEmailOutreach();

  const [drafts, setDrafts] = useState<OutreachDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All Statuses');
  const [page, setPage] = useState(1);

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkPrepOpen, setBulkPrepOpen] = useState(false);

  // Quick Editor Modal
  const [editingDraft, setEditingDraft] = useState<OutreachDraft | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editStatus, setEditStatus] = useState<'draft' | 'ready' | 'archived'>('draft');

  const loadDrafts = async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { page, limit: 15 };
      if (selectedStatus !== 'All Statuses') params.status = selectedStatus;
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const res = await getDrafts(params);
      setDrafts(res.drafts);
      setPagination(res.pagination);
    } catch (err) {
      console.error('Failed to load drafts', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrafts();
  }, [page, selectedStatus, searchTerm]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === drafts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(drafts.map((d) => d._id));
    }
  };

  const handleBulkStatusChange = async (targetStatus: string) => {
    if (selectedIds.length === 0) return;
    try {
      await bulkAction({
        draftIds: selectedIds,
        action: 'updateStatus',
        targetStatus
      });
      toast(`Updated ${selectedIds.length} drafts to ${targetStatus.toUpperCase()}`, 'success', 'Bulk Updated');
      setSelectedIds([]);
      loadDrafts();
    } catch (err: any) {
      toast(err.message || 'Bulk update failed', 'error', 'Error');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0 || !window.confirm(`Delete ${selectedIds.length} drafts permanently?`)) return;
    try {
      await bulkAction({
        draftIds: selectedIds,
        action: 'delete'
      });
      toast(`Deleted ${selectedIds.length} drafts`, 'success', 'Deleted');
      setSelectedIds([]);
      loadDrafts();
    } catch (err: any) {
      toast(err.message || 'Bulk delete failed', 'error', 'Error');
    }
  };

  const openQuickEdit = (draft: OutreachDraft, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingDraft(draft);
    setEditSubject(draft.subject);
    setEditBody(draft.body);
    setEditStatus(draft.status || 'draft');
  };

  const handleSaveEditModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDraft) return;
    try {
      await updateDraft(editingDraft._id, {
        subject: editSubject,
        body: editBody,
        status: editStatus
      });
      toast('Draft copy updated.', 'success', 'Saved');
      setEditingDraft(null);
      loadDrafts();
    } catch (err: any) {
      toast(err.message || 'Update failed', 'error', 'Error');
    }
  };

  const handleDeleteSingle = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete draft?')) return;
    try {
      await deleteDraft(id);
      toast('Draft deleted.', 'success', 'Deleted');
      loadDrafts();
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/email-outreach')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to Outreach Dashboard
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            Outreach Draft Manager & Review
          </h2>
        </div>

        <div className="flex gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => setBulkPrepOpen(true)}
            className="inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
          >
            <Sparkles size={15} />
            Bulk Prepare Drafts
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row justify-between gap-3 bg-card border border-card-border p-4 rounded-2xl shadow-sm">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search subject, business name, or email..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-3 py-2 text-xs border border-card-border rounded-xl bg-background focus:outline-none"
          />
        </div>

        <div className="flex gap-2 flex-wrap items-center">
          <select
            value={selectedStatus}
            onChange={(e) => { setSelectedStatus(e.target.value); setPage(1); }}
            className="text-xs p-2 border border-card-border rounded-xl bg-background text-foreground font-bold focus:outline-none"
          >
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st === 'All Statuses' ? st : st.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Action Bar (Visible when items selected) */}
      {selectedIds.length > 0 && (
        <div className="p-3 bg-primary/10 border border-primary/20 rounded-xl flex items-center justify-between gap-3 animate-fade-in text-xs">
          <span className="font-bold text-foreground">
            {selectedIds.length} draft(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleBulkStatusChange('ready')}
              className="px-3 py-1.5 bg-status-interested text-white text-[11px] font-bold rounded-lg shadow"
            >
              Mark as READY
            </button>
            <button
              onClick={() => handleBulkStatusChange('draft')}
              className="px-3 py-1.5 bg-card border border-card-border hover:bg-muted text-[11px] font-bold rounded-lg"
            >
              Set as DRAFT
            </button>
            <button
              onClick={() => handleBulkStatusChange('archived')}
              className="px-3 py-1.5 bg-card border border-card-border hover:bg-muted text-[11px] font-bold rounded-lg"
            >
              Archive
            </button>
            <button
              onClick={handleBulkDelete}
              className="px-3 py-1.5 bg-status-lost text-white text-[11px] font-bold rounded-lg shadow"
            >
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Datatable */}
      <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-muted/40 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : drafts.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <FileText size={36} className="text-muted-foreground/30 mx-auto" />
            <p className="text-xs font-bold text-foreground">No Outreach Drafts Found</p>
            <p className="text-[11px] text-muted-foreground">Prepare or generate outreach copy to populate this list.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/20 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="p-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === drafts.length && drafts.length > 0}
                      onChange={toggleSelectAll}
                      className="rounded border-card-border"
                    />
                  </th>
                  <th className="p-3">Subject Line</th>
                  <th className="p-3">Lead / Business</th>
                  <th className="p-3">Recipient Email</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Updated</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {drafts.map((draft) => (
                  <tr
                    key={draft._id}
                    onClick={() => navigate(`/ai-email/${draft._id}`)}
                    className="hover:bg-primary/5 transition-colors cursor-pointer group"
                  >
                    <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(draft._id)}
                        onChange={() => toggleSelect(draft._id)}
                        className="rounded border-card-border"
                      />
                    </td>
                    <td className="p-3">
                      <span className="font-bold text-foreground block group-hover:text-primary transition-colors">
                        {draft.subject}
                      </span>
                      {draft.templateUsed && (
                        <span className="text-[9px] text-muted-foreground">Formula: {draft.templateUsed}</span>
                      )}
                    </td>
                    <td className="p-3 font-semibold text-foreground">
                      {draft.businessName || draft.leadId?.businessName || 'General Outreach'}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-muted-foreground">
                      {draft.recipientEmail || draft.leadId?.email || 'N/A'}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${draft.status === 'ready' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-followup/10 text-status-followup border-status-followup/20'}`}>
                        {draft.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 text-muted-foreground text-[11px]">
                      {new Date(draft.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          title="Quick Edit"
                          onClick={(e) => openQuickEdit(draft, e)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          title="Delete Draft"
                          onClick={(e) => handleDeleteSingle(draft._id, e)}
                          className="p-1.5 text-muted-foreground hover:text-status-lost hover:bg-muted rounded-lg transition-colors"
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

        {/* Pagination Footer */}
        {pagination.pages > 1 && (
          <div className="p-4 border-t border-card-border flex justify-between items-center text-xs">
            <span className="text-[11px] text-muted-foreground">
              Page {pagination.page} of {pagination.pages} ({pagination.total} total drafts)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 border border-card-border rounded-lg disabled:opacity-50"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage(p => p + 1)}
                className="p-1.5 border border-card-border rounded-lg disabled:opacity-50"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Edit Modal */}
      {editingDraft && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 text-left animate-fade-in">
          <div className="bg-card border border-card-border rounded-2xl p-6 w-full max-w-xl shadow-2xl space-y-4">
            
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="text-sm font-bold font-brand text-foreground">Edit Outreach Copy</h3>
              <button onClick={() => setEditingDraft(null)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveEditModal} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Subject</label>
                <input
                  type="text"
                  required
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Body</label>
                <textarea
                  rows={8}
                  required
                  value={editBody}
                  onChange={(e) => setEditBody(e.target.value)}
                  className="w-full p-3 border border-card-border rounded-xl bg-background font-mono text-xs focus:outline-none leading-relaxed"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as any)}
                  className="w-full p-2 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
                >
                  <option value="draft">DRAFT (Reviewing)</option>
                  <option value="ready">READY (Prepared for SMTP)</option>
                  <option value="archived">ARCHIVED</option>
                </select>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingDraft(null)}
                  className="px-4 py-2 border border-card-border rounded-xl font-bold text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="px-4 py-2 bg-primary text-white font-bold rounded-xl shadow cursor-pointer"
                >
                  Save Copy
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Bulk Preparation Modal */}
      <BulkPrepModal
        isOpen={bulkPrepOpen}
        onClose={() => setBulkPrepOpen(false)}
        onSuccess={loadDrafts}
      />

    </div>
  );
};

export default DraftManagerPage;
