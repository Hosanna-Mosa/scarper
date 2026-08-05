import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Bookmark, Plus, Search, Trash2, Edit3, Copy, 
  Sparkles, Star, Layers, X, Check, Globe, AlertTriangle, MessageSquare, Info, Send, Loader2
} from 'lucide-react';
import { useEmailTemplates, EmailTemplate } from '../../../hooks/useEmailTemplates';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

const CATEGORIES = [
  'All Categories',
  'Cold Outreach',
  'SEO',
  'Website Development',
  'Automation',
  'Consultation',
  'Custom'
];

const VARIABLE_TAGS = [
  { tag: '{{business_name}}', label: 'Business Name', desc: 'Name of the lead' },
  { tag: '{{category}}', label: 'Category', desc: 'Business industry type' },
  { tag: '{{city}}', label: 'City', desc: 'Business location city' },
  { tag: '{{website}}', label: 'Website URL', desc: 'Lead website address' },
  { tag: '{{rating}}', label: 'Rating', desc: 'Google star rating (e.g. 4.8)' },
  { tag: '{{reviews_count}}', label: 'Review Count', desc: 'Number of Google reviews' },
  { tag: '{{health_score}}', label: 'Health Score', desc: 'Website audit score (e.g. 62)' },
  { tag: '{{issues_list}}', label: 'Issues List', desc: 'Formatted table of audited technical flaws' },
];

const TemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { templates, loading, fetchTemplates, createTemplate, updateTemplate, deleteTemplate } = useEmailTemplates();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All Categories');

  // Modal State for New/Edit Template
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<any>('Cold Outreach');
  const [patternTab, setPatternTab] = useState<'hasWebsite' | 'noWebsite'>('hasWebsite');

  // Pattern 1: Business HAS a website
  const [hasWebsiteSubject, setHasWebsiteSubject] = useState('');
  const [hasWebsiteBody, setHasWebsiteBody] = useState('');

  // Pattern 2: Business HAS NO website
  const [noWebsiteSubject, setNoWebsiteSubject] = useState('');
  const [noWebsiteBody, setNoWebsiteBody] = useState('');

  const [tone, setTone] = useState('Professional');

  // AI Refinement Prompt Box State
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiRefining, setAiRefining] = useState(false);

  useEffect(() => {
    fetchTemplates();
  }, []);

  const openCreateModal = () => {
    setEditingTemplate(null);
    setTitle('');
    setCategory('Cold Outreach');
    setPatternTab('hasWebsite');
    setAiPrompt('');
    setHasWebsiteSubject('Website audit & client acquisition strategy for {{business_name}}?');
    setHasWebsiteBody('Hi,\n\nI was reviewing {{category}} providers in {{city}} and conducted a digital health audit for {{business_name}}.\n\nWebsite Health Score: {{health_score}} / 100\n\nIssues Found:\n{{issues_list}}\n\nThese issues directly impact your online conversion and search ranking. We have already prepared the exact fixes to resolve these technical gaps.\n\nWould you be open to a quick 10-minute demo call this week to review the solution?');
    setNoWebsiteSubject('Client acquisition & website prototype for {{business_name}}?');
    setNoWebsiteBody('Hi,\n\nI was reviewing {{category}} providers in {{city}} and noticed {{business_name}}. You already have {{reviews_count}} Google reviews with a {{rating}}★ rating, but without a dedicated website, potential clients cannot book online directly.\n\nWe have already built a prototype website tailored for {{business_name}}.\n\nWould you like to review the live prototype link or schedule a 10-minute demo call?');
    setTone('Professional');
    setModalOpen(true);
  };

  const openEditModal = (tmpl: EmailTemplate, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingTemplate(tmpl);
    setTitle(tmpl.title);
    setCategory(tmpl.category);
    setPatternTab('hasWebsite');
    setAiPrompt('');
    setHasWebsiteSubject(tmpl.hasWebsiteSubject || tmpl.subjectPattern || 'Website audit for {{business_name}}');
    setHasWebsiteBody(tmpl.hasWebsiteBody || tmpl.bodyPattern || 'Hi,\n\nI conducted a digital audit for {{business_name}}...\n\nScore: {{health_score}}/100\n{{issues_list}}');
    setNoWebsiteSubject(tmpl.noWebsiteSubject || 'Website prototype for {{business_name}}');
    setNoWebsiteBody(tmpl.noWebsiteBody || 'Hi,\n\nYou have {{reviews_count}} reviews with a {{rating}}★ rating, but no website...\n\nWe built a prototype for {{business_name}}.');
    setTone(tmpl.tone || 'Professional');
    setModalOpen(true);
  };

  const handleInsertVariable = (tag: string, targetField: 'hasWebsiteSubject' | 'hasWebsiteBody' | 'noWebsiteSubject' | 'noWebsiteBody') => {
    if (targetField === 'hasWebsiteSubject') setHasWebsiteSubject(prev => prev + ' ' + tag);
    if (targetField === 'hasWebsiteBody') setHasWebsiteBody(prev => prev + ' ' + tag);
    if (targetField === 'noWebsiteSubject') setNoWebsiteSubject(prev => prev + ' ' + tag);
    if (targetField === 'noWebsiteBody') setNoWebsiteBody(prev => prev + ' ' + tag);
  };

  // AI Co-Pilot Assistant Request
  const handleAiRefinePattern = async () => {
    if (!aiPrompt.trim()) {
      toast('Please enter a prompt instruction for AI.', 'error', 'Validation Error');
      return;
    }

    const currentSubject = patternTab === 'hasWebsite' ? hasWebsiteSubject : noWebsiteSubject;
    const currentBody = patternTab === 'hasWebsite' ? hasWebsiteBody : noWebsiteBody;

    setAiRefining(true);
    try {
      const res: any = await apiClient.post('/ai-email/refine-template', {
        aiPrompt,
        patternType: patternTab,
        currentSubject,
        currentBody,
        title,
        category
      });

      if (res.success && res.data) {
        if (patternTab === 'hasWebsite') {
          if (res.data.subject) setHasWebsiteSubject(res.data.subject);
          if (res.data.body) setHasWebsiteBody(res.data.body);
        } else {
          if (res.data.subject) setNoWebsiteSubject(res.data.subject);
          if (res.data.body) setNoWebsiteBody(res.data.body);
        }
        toast(`Pattern (${patternTab === 'hasWebsite' ? 'Has Website' : 'No Website'}) refined by AI!`, 'success', 'AI Refinement Applied');
        setAiPrompt('');
      } else {
        throw new Error(res.message || 'AI refinement failed');
      }
    } catch (err: any) {
      toast(err.message || 'AI refinement error', 'error', 'Error');
    } finally {
      setAiRefining(false);
    }
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Partial<EmailTemplate> = {
        title,
        category,
        hasWebsiteSubject,
        hasWebsiteBody,
        noWebsiteSubject,
        noWebsiteBody,
        subjectPattern: hasWebsiteSubject,
        bodyPattern: hasWebsiteBody,
        tone,
        variables: ['business_name', 'category', 'city', 'rating', 'reviews_count', 'health_score', 'issues_list']
      };

      if (editingTemplate) {
        await updateTemplate(editingTemplate._id, payload);
        toast('Dual-pattern template updated successfully.', 'success', 'Saved');
      } else {
        await createTemplate(payload);
        toast('New dual-pattern template created.', 'success', 'Created');
      }
      setModalOpen(false);
    } catch (err: any) {
      toast(err.message || 'Operation failed', 'error', 'Error');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm('Delete this template?')) return;
    try {
      await deleteTemplate(id);
      toast('Template deleted.', 'success', 'Deleted');
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    }
  };

  const filteredTemplates = templates.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (t.hasWebsiteSubject && t.hasWebsiteSubject.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCat = selectedCategory === 'All Categories' || t.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Email Outreach Templates</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Create multi-pattern email templates with dynamic variable placeholders for Has-Website vs. No-Website leads.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer"
        >
          <Plus size={15} />
          Create New Template
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search templates by title or variables..."
            className="w-full pl-9 pr-4 py-2 bg-card border border-card-border rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-primary font-medium"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'bg-card border border-card-border text-muted-foreground hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      {loading && templates.length === 0 ? (
        <div className="p-12 text-center text-xs text-muted-foreground font-semibold">Loading outreach templates...</div>
      ) : filteredTemplates.length === 0 ? (
        <div className="p-12 text-center bg-card border border-card-border rounded-2xl space-y-3">
          <Bookmark className="w-8 h-8 text-muted-foreground mx-auto" />
          <h3 className="text-sm font-bold">No templates found</h3>
          <p className="text-xs text-muted-foreground">Create your first dual-pattern template to automate consistent outreach.</p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-bold rounded-xl"
          >
            <Plus size={14} /> Create Template
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTemplates.map((tmpl) => (
            <div
              key={tmpl._id}
              onClick={(e) => openEditModal(tmpl, e)}
              className="group bg-card border border-card-border hover:border-primary/40 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="px-2.5 py-0.5 text-[10px] font-extrabold rounded-full bg-primary/10 text-primary border border-primary/20">
                    {tmpl.category}
                  </span>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => openEditModal(tmpl, e)}
                      className="p-1 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={(e) => handleDelete(tmpl._id, e)}
                      className="p-1 hover:bg-red-500/10 rounded-lg text-muted-foreground hover:text-red-500"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                    {tmpl.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground font-medium mt-1 line-clamp-1">
                    🌐 Has Website: <span className="text-foreground">{tmpl.hasWebsiteSubject || tmpl.subjectPattern}</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground font-medium mt-0.5 line-clamp-1">
                    🚫 No Website: <span className="text-foreground">{tmpl.noWebsiteSubject || 'No website pattern set'}</span>
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-card-border/60 flex items-center justify-between text-[10px] text-muted-foreground font-bold">
                <span className="flex items-center gap-1">
                  <Globe size={11} className="text-emerald-500" /> Dual-Pattern Enabled
                </span>
                <span className="px-2 py-0.5 rounded-md bg-muted text-foreground">
                  {tmpl.tone || 'Professional'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE / EDIT DUAL-PATTERN TEMPLATE MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-5 animate-slide-in max-h-[90vh] overflow-y-auto text-left">
            
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground font-brand">
                  {editingTemplate ? 'Edit Business Outreach Template' : 'Create New Business Outreach Template'}
                </h3>
                <p className="text-xs text-muted-foreground">
                  Configure two distinct patterns (Has Website vs. No Website) with dynamic variables.
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 hover:bg-muted rounded-xl text-muted-foreground"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="space-y-4">
              
              {/* Template Meta Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Template Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Website Audit & Prototype Outreach"
                    className="w-full px-3 py-2 bg-muted border border-card-border rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-muted border border-card-border rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {CATEGORIES.filter(c => c !== 'All Categories').map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* AI Co-Pilot Refinement Prompt Box */}
              <div className="p-4 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 border border-indigo-500/20 rounded-2xl space-y-2.5">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-extrabold text-foreground flex items-center gap-1.5">
                    <Sparkles size={15} className="text-indigo-500 animate-pulse" /> AI Co-Pilot: Tell AI how to rewrite this pattern
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400">
                    Refining: {patternTab === 'hasWebsite' ? 'Pattern 1 (Has Website)' : 'Pattern 2 (No Website)'}
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAiRefinePattern();
                      }
                    }}
                    placeholder={`e.g. "Make ${patternTab === 'hasWebsite' ? 'Pattern 1' : 'Pattern 2'} body text sound friendlier and emphasize mobile appointment booking..."`}
                    className="flex-1 px-3 me-1 py-2 bg-background border border-card-border rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500 text-foreground"
                  />

                  <button
                    type="button"
                    disabled={aiRefining || !aiPrompt.trim()}
                    onClick={handleAiRefinePattern}
                    className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-indigo-500/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {aiRefining ? (
                      <>
                        <Loader2 size={14} className="animate-spin" /> Refining...
                      </>
                    ) : (
                      <>
                        <Sparkles size={14} /> Refine via AI
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Dynamic Variables Cheatsheet */}
              <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl space-y-2">
                <span className="text-[11px] font-bold text-primary flex items-center gap-1">
                  <Info size={12} /> Available Dynamic Variables (Click to insert):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {VARIABLE_TAGS.map(v => (
                    <button
                      key={v.tag}
                      type="button"
                      onClick={() => handleInsertVariable(v.tag, patternTab === 'hasWebsite' ? 'hasWebsiteBody' : 'noWebsiteBody')}
                      className="px-2 py-1 bg-card hover:bg-primary hover:text-white border border-card-border text-[10px] font-mono font-bold rounded-md transition-all cursor-pointer"
                      title={v.desc}
                    >
                      {v.tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pattern Tabs */}
              <div className="border border-card-border rounded-2xl p-4 space-y-4 bg-muted/30">
                <div className="flex items-center gap-2 border-b border-card-border pb-3">
                  <button
                    type="button"
                    onClick={() => setPatternTab('hasWebsite')}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      patternTab === 'hasWebsite'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'bg-card border border-card-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <Globe size={14} /> Pattern 1: Business HAS Website
                  </button>

                  <button
                    type="button"
                    onClick={() => setPatternTab('noWebsite')}
                    className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      patternTab === 'noWebsite'
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'bg-card border border-card-border text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <AlertTriangle size={14} /> Pattern 2: Business HAS NO Website
                  </button>
                </div>

                {/* Pattern 1 Content */}
                {patternTab === 'hasWebsite' && (
                  <div className="space-y-3 animate-slide-in">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-bold text-foreground">Subject Line (Has Website)</label>
                        <button
                          type="button"
                          onClick={() => handleInsertVariable('{{business_name}}', 'hasWebsiteSubject')}
                          className="text-[10px] text-primary font-bold hover:underline"
                        >
                          + Add {'{{business_name}}'}
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        value={hasWebsiteSubject}
                        onChange={(e) => setHasWebsiteSubject(e.target.value)}
                        placeholder="Website audit & client acquisition strategy for {{business_name}}?"
                        className="w-full px-3 py-2 bg-card border border-card-border rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Body Content (Has Website)</label>
                      <textarea
                        rows={7}
                        required
                        value={hasWebsiteBody}
                        onChange={(e) => setHasWebsiteBody(e.target.value)}
                        placeholder="Hi,\n\nI was reviewing {{category}} providers in {{city}} and conducted a digital health audit for {{business_name}}.\n\nWebsite Health Score: {{health_score}} / 100\n\nIssues Found:\n{{issues_list}}"
                        className="w-full px-3 py-2 bg-card border border-card-border rounded-xl text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>
                )}

                {/* Pattern 2 Content */}
                {patternTab === 'noWebsite' && (
                  <div className="space-y-3 animate-slide-in">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs font-bold text-foreground">Subject Line (No Website)</label>
                        <button
                          type="button"
                          onClick={() => handleInsertVariable('{{business_name}}', 'noWebsiteSubject')}
                          className="text-[10px] text-primary font-bold hover:underline"
                        >
                          + Add {'{{business_name}}'}
                        </button>
                      </div>
                      <input
                        type="text"
                        required
                        value={noWebsiteSubject}
                        onChange={(e) => setNoWebsiteSubject(e.target.value)}
                        placeholder="Client acquisition & website prototype for {{business_name}}?"
                        className="w-full px-3 py-2 bg-card border border-card-border rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-foreground block mb-1">Body Content (No Website)</label>
                      <textarea
                        rows={7}
                        required
                        value={noWebsiteBody}
                        onChange={(e) => setNoWebsiteBody(e.target.value)}
                        placeholder="Hi,\n\nI noticed {{business_name}} has {{reviews_count}} Google reviews with a {{rating}}★ rating, but no website...\n\nWe built a prototype tailored for {{business_name}}."
                        className="w-full px-3 py-2 bg-card border border-card-border rounded-xl text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end items-center gap-2 pt-2 border-t border-card-border">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-card-border text-xs font-semibold rounded-xl hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Save Dual-Pattern Template
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default TemplatesPage;
