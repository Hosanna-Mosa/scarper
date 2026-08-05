import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Save, Copy, Trash2, Check, Sparkles, Star, Edit3, Eye
} from 'lucide-react';
import { useAiEmail, EmailDraft } from '../../../hooks/useAiEmail';
import { useToast } from '../../../components/Toast';

const EmailEditorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getDraftById, updateDraft, deleteDraft, saveDraft, loading } = useAiEmail();

  const [draft, setDraft] = useState<EmailDraft | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [tone, setTone] = useState('Cold Outreach');
  const [status, setStatus] = useState<'draft' | 'favorite' | 'archived'>('draft');
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');

  useEffect(() => {
    if (id) {
      getDraftById(id).then((d) => {
        if (d) {
          setDraft(d);
          setSubject(d.subject);
          setBody(d.body);
          setTone(d.tone || 'Cold Outreach');
          setStatus(d.status || 'draft');
        }
      });
    }
  }, [id, getDraftById]);

  const handleUpdate = async () => {
    if (!id) return;
    try {
      const updated = await updateDraft(id, {
        subject,
        body,
        tone,
        status
      });
      if (updated) {
        toast('Draft updated successfully.', 'success', 'Saved');
      }
    } catch (err: any) {
      toast(err.message || 'Failed to update draft', 'error', 'Error');
    }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this draft permanently?')) return;
    try {
      await deleteDraft(id);
      toast('Draft deleted.', 'success', 'Deleted');
      navigate('/ai-email');
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    }
  };

  const handleDuplicate = async () => {
    try {
      const duplicated = await saveDraft({
        leadId: draft?.leadId?._id || draft?.leadId,
        subject: `${subject} (Copy)`,
        body,
        tone,
        length: draft?.length || 'Medium',
        language: draft?.language || 'English',
        provider: draft?.provider || 'Google Gemini',
        model: draft?.model || 'gemini-2.0-flash',
        status: 'draft',
        metadata: draft?.metadata
      });
      if (duplicated) {
        toast('Draft duplicated.', 'success', 'Duplicated');
        navigate(`/ai-email/${duplicated._id}`);
      }
    } catch (err: any) {
      toast(err.message || 'Duplication failed', 'error', 'Error');
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
    setCopied(true);
    toast('Copy saved to clipboard.', 'success', 'Copied');
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading && !draft) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto py-12 text-left animate-pulse">
        <div className="h-8 bg-card border border-card-border w-1/3 rounded-xl" />
        <div className="h-96 bg-card border border-card-border rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/ai-email')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to AI Email Dashboard
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <Edit3 className="w-5 h-5 text-primary" />
            Edit Saved Outreach Copy
          </h2>
          {draft?.metadata?.businessName && (
            <p className="text-xs text-muted-foreground font-semibold">
              Business Target: <strong className="text-foreground">{draft.metadata.businessName}</strong> ({draft.metadata.category || 'Lead'})
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={handleDuplicate}
            className="inline-flex items-center gap-1 px-3 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl shadow-sm transition-all"
          >
            <Copy size={13} />
            Duplicate
          </button>

          <button
            onClick={handleDelete}
            className="inline-flex items-center gap-1 px-3 py-2 bg-card border border-card-border hover:border-status-lost hover:text-status-lost text-xs font-bold rounded-xl shadow-sm transition-all"
          >
            <Trash2 size={13} />
            Delete
          </button>

          <button
            onClick={handleUpdate}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
          >
            <Save size={15} />
            Save Changes
          </button>
        </div>
      </div>

      {/* Editor Panel */}
      <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-5">
        
        <div className="flex justify-between items-center border-b border-card-border pb-3">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('editor')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'editor' ? 'bg-primary text-white' : 'hover:bg-muted text-muted-foreground'}`}
            >
              <Edit3 size={13} />
              Editor
            </button>
            <button
              onClick={() => setActiveTab('preview')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'preview' ? 'bg-primary text-white' : 'hover:bg-muted text-muted-foreground'}`}
            >
              <Eye size={13} />
              Preview
            </button>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="text-xs p-1.5 border border-card-border rounded-lg bg-background text-foreground font-bold focus:outline-none"
            >
              <option value="draft">Draft</option>
              <option value="favorite">Favorite Star</option>
              <option value="archived">Archived</option>
            </select>

            <button
              onClick={handleCopy}
              className="px-3 py-1.5 bg-muted/30 border border-card-border hover:bg-muted text-xs font-bold rounded-lg flex items-center gap-1"
            >
              {copied ? <Check size={13} className="text-status-interested" /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        {activeTab === 'editor' ? (
          <div className="space-y-4 text-xs">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Subject Line</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground font-bold focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Body Copy</label>
              <textarea
                rows={16}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                className="w-full p-3 border border-card-border rounded-xl bg-background text-foreground font-medium focus:outline-none font-mono text-xs leading-relaxed"
              />
            </div>
          </div>
        ) : (
          <div className="p-6 border border-card-border rounded-xl bg-muted/10 text-xs space-y-4 leading-relaxed">
            <div className="border-b border-card-border pb-3">
              <span className="text-[10px] font-bold uppercase text-muted-foreground block">Subject</span>
              <h4 className="text-sm font-bold text-foreground">{subject}</h4>
            </div>
            <div className="whitespace-pre-wrap text-muted-foreground font-semibold">
              {body}
            </div>
          </div>
        )}

      </div>

    </div>
  );
};

export default EmailEditorPage;
