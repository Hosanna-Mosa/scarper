import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Sparkles, ArrowLeft, Brain, Globe, Copy, Save, RefreshCw, 
  Settings2, Eye, Edit3, ShieldCheck, Check, Layers, AlertCircle, FileText
} from 'lucide-react';
import { useAiEmail } from '../../../hooks/useAiEmail';
import { useLead } from '../../../hooks/useLead';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

interface LeadOption {
  _id: string;
  businessName: string;
  category?: string;
  website?: string;
}

const TONES = [
  'Professional',
  'Friendly',
  'Cold Outreach',
  'Warm Follow-up',
  'Consultation',
  'Sales',
  'Promotional'
];

const LENGTHS = ['Short', 'Medium', 'Long'];
const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Hindi', 'Telugu'];

const PROMPT_VARIABLES = [
  '{{business_name}}',
  '{{category}}',
  '{{city}}',
  '{{website}}',
  '{{offer}}',
  '{{cta}}',
  '{{audit_summary}}',
  '{{ai_score}}'
];

const GenerateEmailWorkstation: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { generateEmail, saveDraft, generating, loading } = useAiEmail();

  const leadIdQuery = searchParams.get('leadId') || '';
  const templateIdQuery = searchParams.get('templateId') || '';

  // Selector state if no lead query
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState(leadIdQuery);

  // Lead background details
  const { lead, loading: leadLoading } = useLead(selectedLeadId || undefined);
  const [auditScore, setAuditScore] = useState<number | null>(null);
  const [aiScore, setAiScore] = useState<number | null>(null);
  const [auditSummaryText, setAuditSummaryText] = useState('');
  const [businessGapsText, setBusinessGapsText] = useState('');

  // Workstation Form States
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('');
  const [website, setWebsite] = useState('');
  const [location, setLocation] = useState('');
  const [summary, setSummary] = useState('');

  const [targetAudience, setTargetAudience] = useState('Business Owner / Managing Director');
  const [offer, setOffer] = useState('Free website audit & local growth consultation');
  const [cta, setCta] = useState('Reply to schedule a quick 10-minute demo call');

  const [tone, setTone] = useState('Cold Outreach');
  const [length, setLength] = useState('Medium');
  const [language, setLanguage] = useState('English');
  const [additionalInstructions, setAdditionalInstructions] = useState('');

  // Provider Settings
  const [provider, setProvider] = useState('Qwen 2.5 AI');
  const [model, setModel] = useState('qwen2.5');
  const [temperature, setTemperature] = useState(0.7);

  // Generated Output States & Editor
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [signature, setSignature] = useState('Best regards,\nTriozen Tech Team');
  const [activeTab, setActiveTab] = useState<'editor' | 'preview'>('editor');
  const [copied, setCopied] = useState(false);

  // Load available leads for dropdown selection
  useEffect(() => {
    const fetchLeadsList = async () => {
      try {
        const res: any = await apiClient.get('/leads', { params: { limit: 100 } });
        if (res.success) setLeads(res.data || []);
      } catch (err) {
        console.error('Fetch leads failed', err);
      }
    };
    fetchLeadsList();
  }, []);

  // When lead is selected or loaded, auto-populate details, audit, & AI scores
  useEffect(() => {
    if (lead) {
      setBusinessName(lead.businessName || '');
      setCategory(lead.category || '');
      setWebsite(lead.website || '');
      setLocation(lead.address || lead.city || 'Local Region');

      // Fetch audit & AI score details asynchronously
      const fetchAuditAndScore = async () => {
        try {
          const [auditRes, scoreRes]: any[] = await Promise.allSettled([
            apiClient.get(`/scraper/leads/${lead._id}/audit`),
            apiClient.get(`/leads/${lead._id}/score`)
          ]);

          if (auditRes.status === 'fulfilled' && auditRes.value?.success) {
            const a = auditRes.value.data;
            setAuditScore(a.auditScore || 0);
            setAuditSummaryText(`Programmatic Score: ${a.auditScore}/100 | Load Time: ${a.performance?.loadTimeMs || 0}ms`);
          }

          if (scoreRes.status === 'fulfilled' && scoreRes.value?.success) {
            const s = scoreRes.value.data;
            setAiScore(s.qualificationScore || 0);
            if (s.painPoints && s.painPoints.length > 0) {
              setBusinessGapsText(s.painPoints.join(', '));
            }
          }
        } catch (err) {
          console.error('Auto-load audit error', err);
        }
      };

      fetchAuditAndScore();
    }
  }, [lead]);

  // Handle AI Email Generation Submit
  const handleGenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const generated = await generateEmail({
        leadId: selectedLeadId || undefined,
        businessName,
        businessCategory: category,
        website,
        location,
        businessSummary: summary,
        auditSummary: auditSummaryText,
        aiScore,
        businessGaps: businessGapsText,
        targetAudience,
        offer,
        cta,
        tone,
        length,
        language,
        additionalInstructions,
        provider,
        model,
        temperature
      });

      if (generated) {
        setSubject(generated.subject || `Personalized Growth Pitch for ${businessName}`);
        setBody(generated.body || '');
        if (generated.signature) setSignature(generated.signature);
        
        const source = generated.metadata?.generationSource || 'AI Engine';
        console.log(`🔍 [AI Email Generation Source]: ${source}`, generated.metadata);
        
        if (source.includes('Fallback') || source.includes('Engine')) {
          toast(`Generated via Category-Aware Fallback Engine (${category || 'Industry'} template).`, 'info', 'Source: Fallback Engine');
        } else {
          toast(`Generated live via ${source}!`, 'success', 'Source: Google Gemini AI');
        }
      }
    } catch (err: any) {
      toast(err.message || 'Email generation failed. Check API key in settings.', 'error', 'Error');
    }
  };

  // Handle Save Draft
  const handleSaveDraft = async () => {
    if (!subject || !body) {
      toast('Please generate or compose an email subject and body before saving.', 'error', 'Draft Empty');
      return;
    }
    try {
      const saved = await saveDraft({
        leadId: selectedLeadId || undefined,
        subject,
        body: `${body}\n\n${signature}`,
        tone,
        length,
        language,
        provider,
        model,
        temperature,
        promptUsed: additionalInstructions,
        targetAudience,
        offer,
        cta,
        metadata: {
          businessName,
          category,
          website,
          city: location,
          auditScore,
          aiScore
        }
      });
      if (saved) {
        toast('Outreach copy saved to Drafts library.', 'success', 'Draft Saved');
        navigate('/ai-email');
      }
    } catch (err: any) {
      toast(err.message || 'Failed to save draft.', 'error', 'Error');
    }
  };

  const handleCopyText = () => {
    const fullText = `Subject: ${subject}\n\n${body}\n\n${signature}`;
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    toast('Email copy copied to clipboard.', 'success', 'Copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const insertVariable = (varName: string) => {
    setAdditionalInstructions((prev) => `${prev} ${varName}`.trim());
  };

  // Word & Character count calculations
  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;
  const charCount = body.length;

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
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
            <Sparkles className="w-5 h-5 text-primary" />
            AI Email Generation Workstation
          </h2>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={handleCopyText}
            disabled={!body}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl transition-all cursor-pointer shadow-sm disabled:opacity-50"
          >
            {copied ? <Check size={14} className="text-status-interested" /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy Email'}
          </button>

          <button
            onClick={handleSaveDraft}
            disabled={loading || !body}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <Save size={15} />
            Save Draft
          </button>
        </div>
      </div>

      {/* Main Grid: Form Parameters (Left) vs Output Editor/Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (5 Cols): Prompt Parameters & Lead Data */}
        <div className="lg:col-span-5 space-y-5">
          
          <form onSubmit={handleGenerateSubmit} className="space-y-5">
            
            {/* 1. Lead Selection & Auto-Loaded Context Card */}
            <div className="bg-card border border-card-border p-4.5 rounded-2xl shadow-sm space-y-4 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-card-border">
                <span className="font-bold text-foreground font-brand">Lead Profile & Qualification Context</span>
                {leadLoading && <span className="text-[10px] text-primary animate-pulse">Loading lead...</span>}
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider block text-muted-foreground">Select CRM Lead</label>
                <select
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-lg bg-background text-foreground font-semibold focus:outline-none"
                >
                  <option value="">Manual Entry (No lead bound)</option>
                  {leads.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.businessName} ({l.category || 'Local Lead'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Auto-Loaded Badges */}
              {(auditScore !== null || aiScore !== null) && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-2.5 border border-card-border rounded-xl bg-primary/5 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] text-muted-foreground font-bold uppercase block">Website Audit</span>
                      <span className="text-xs font-bold text-foreground">{auditScore}/100</span>
                    </div>
                    <Globe size={16} className="text-primary" />
                  </div>

                  <div className="p-2.5 border border-card-border rounded-xl bg-primary/5 flex items-center justify-between">
                    <div>
                      <span className="text-[9px] text-muted-foreground font-bold uppercase block">AI Qualification</span>
                      <span className="text-xs font-bold text-foreground">{aiScore}/100</span>
                    </div>
                    <Brain size={16} className="text-primary" />
                  </div>
                </div>
              )}

              {/* Input fields */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Business Name</label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1 text-left">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Category</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* 2. Target Audience, Offer & CTA */}
            <div className="bg-card border border-card-border p-4.5 rounded-2xl shadow-sm space-y-3.5 text-xs text-left">
              <span className="font-bold text-foreground font-brand block border-b border-card-border pb-2">Offer & Value Proposition</span>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Target Audience</label>
                <input
                  type="text"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Value Offer / Solution</label>
                <input
                  type="text"
                  value={offer}
                  onChange={(e) => setOffer(e.target.value)}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Call-to-Action (CTA)</label>
                <input
                  type="text"
                  value={cta}
                  onChange={(e) => setCta(e.target.value)}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>
            </div>

            {/* 3. Tone, Length, Language & Prompt Variables */}
            <div className="bg-card border border-card-border p-4.5 rounded-2xl shadow-sm space-y-4 text-xs text-left">
              <span className="font-bold text-foreground font-brand block border-b border-card-border pb-2">Copy Style & Prompt Variables</span>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Tone</label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground font-semibold focus:outline-none"
                  >
                    {TONES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Length</label>
                  <select
                    value={length}
                    onChange={(e) => setLength(e.target.value)}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground font-semibold focus:outline-none"
                  >
                    {LENGTHS.map(l => <option key={l} value={l}>{l}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Language</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground font-semibold focus:outline-none"
                  >
                    {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                  </select>
                </div>
              </div>

              {/* Prompt Variables Toolbar */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Insert Prompt Variables</span>
                <div className="flex flex-wrap gap-1.5">
                  {PROMPT_VARIABLES.map(v => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertVariable(v)}
                      className="px-2 py-0.5 border border-card-border bg-muted/30 hover:bg-primary/10 hover:text-primary rounded text-[10px] font-mono transition-colors"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Custom Prompt Instructions</label>
                <textarea
                  rows={2}
                  placeholder="e.g. mention local competitors, keep opening sentence casual..."
                  value={additionalInstructions}
                  onChange={(e) => setAdditionalInstructions(e.target.value)}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>
            </div>

            {/* 4. Provider & Model Settings */}
            <div className="bg-card border border-card-border p-4.5 rounded-2xl shadow-sm space-y-3.5 text-xs text-left">
              <div className="flex items-center gap-1.5 font-bold text-foreground font-brand border-b border-card-border pb-2">
                <Settings2 size={14} className="text-primary" />
                AI Model Engine
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Provider</label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value)}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none font-semibold"
                  >
                    <option value="Qwen 2.5 AI">Qwen 2.5 AI (Custom Deployed)</option>
                    <option value="Google Gemini">Google Gemini</option>
                    <option value="OpenAI">OpenAI GPT</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Model</label>
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none font-semibold"
                  >
                    <option value="qwen2.5">Qwen 2.5 (Default)</option>
                    <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Generate Action Button */}
            <button
              type="submit"
              disabled={generating}
              className="w-full inline-flex justify-center items-center gap-2 px-5 py-3 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
            >
              <RefreshCw size={15} className={generating ? 'animate-spin' : ''} />
              {generating ? 'Generating Cold Outreach Copy...' : 'Generate Personalized Email'}
            </button>

          </form>

        </div>

        {/* Right Column (7 Cols): Rich Email Editor & Interactive Preview */}
        <div className="lg:col-span-7 space-y-4">
          
          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 text-left min-h-[580px] flex flex-col justify-between">
            
            <div className="space-y-4">
              
              {/* Tab Selector Bar */}
              <div className="flex justify-between items-center border-b border-card-border pb-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('editor')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'editor' ? 'bg-primary text-white' : 'hover:bg-muted text-muted-foreground'}`}
                  >
                    <Edit3 size={13} />
                    Rich Editor
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('preview')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'preview' ? 'bg-primary text-white' : 'hover:bg-muted text-muted-foreground'}`}
                  >
                    <Eye size={13} />
                    Live Preview
                  </button>
                </div>

                <div className="text-[10px] text-muted-foreground font-semibold flex items-center gap-3">
                  <span>Words: <strong className="text-foreground">{wordCount}</strong></span>
                  <span>Chars: <strong className="text-foreground">{charCount}</strong></span>
                </div>
              </div>

              {/* Content Panels */}
              {activeTab === 'editor' ? (
                <div className="space-y-3.5 text-xs">
                  
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Email Subject Line</label>
                    <input
                      type="text"
                      placeholder="e.g. Quick question regarding website optimization for {{business_name}}..."
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground font-bold focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Email Message Body</label>
                    <textarea
                      rows={14}
                      placeholder="Generated email body copy will appear here for editing..."
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      className="w-full p-3 border border-card-border rounded-xl bg-background text-foreground font-medium focus:outline-none font-mono text-xs leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Email Sign-off</label>
                    <textarea
                      rows={2}
                      value={signature}
                      onChange={(e) => setSignature(e.target.value)}
                      className="w-full p-2 border border-card-border rounded-xl bg-background text-foreground font-medium focus:outline-none"
                    />
                  </div>

                </div>
              ) : (
                /* Live Preview Mode */
                <div className="p-6 border border-card-border rounded-xl bg-muted/10 text-xs space-y-4 leading-relaxed">
                  <div className="border-b border-card-border pb-3 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-muted-foreground block">Subject</span>
                    <h4 className="text-sm font-bold text-foreground">{subject || 'No Subject Defined'}</h4>
                  </div>

                  <div className="space-y-3 whitespace-pre-wrap font-sans text-muted-foreground font-semibold">
                    {body || <span className="text-muted-foreground/40 italic">Generate or type copy in the editor tab to view live preview.</span>}
                  </div>

                  <div className="pt-4 border-t border-card-border whitespace-pre-wrap font-sans text-foreground font-bold">
                    {signature}
                  </div>
                </div>
              )}

            </div>

            {/* Bottom Controls */}
            <div className="pt-4 border-t border-card-border flex justify-between items-center text-xs">
              <span className="text-[10px] text-muted-foreground font-semibold">
                Status: <strong className="text-status-interested">Draft Ready</strong>
              </span>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyText}
                  disabled={!body}
                  className="px-3 py-1.5 border border-card-border hover:bg-muted text-xs font-bold rounded-lg cursor-pointer disabled:opacity-50"
                >
                  Copy Copy
                </button>

                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={!body}
                  className="px-4 py-1.5 bg-primary text-white text-xs font-bold rounded-lg shadow cursor-pointer disabled:opacity-50"
                >
                  Save to Drafts
                </button>
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};

export default GenerateEmailWorkstation;
