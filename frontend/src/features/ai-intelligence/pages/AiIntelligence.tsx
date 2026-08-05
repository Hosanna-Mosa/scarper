import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { 
  Brain, RefreshCw, Copy, Play, Mail, AlertTriangle, AlertCircle, 
  ArrowLeft, ShieldCheck, Sparkles
} from 'lucide-react';
import { useAiScore } from '../../../hooks/useAiScore';
import { useLead } from '../../../hooks/useLead';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

interface LeadOption {
  _id: string;
  businessName: string;
  category?: string;
}

const AiIntelligence: React.FC = () => {
  const { id: paramId } = useParams<{ id?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  // If ID is not in path params, check search query (for unified routing support)
  const leadId = paramId || searchParams.get('leadId') || null;

  // Custom Hooks
  const { lead, loading: leadLoading, error: leadError } = useLead(leadId || undefined);
  const { score, loading: scoreLoading, error: scoreError, recalculate, generateEmailDraft } = useAiScore(leadId || undefined);

  // States for selector view
  const [leads, setLeads] = useState<LeadOption[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState('');

  // States for Email Draft Editor
  const [promptInstruction, setPromptInstruction] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [drafting, setDrafting] = useState(false);

  // Query leads list if no leadId is bound
  useEffect(() => {
    if (!leadId) {
      const fetchLeads = async () => {
        setLeadsLoading(true);
        try {
          const res: any = await apiClient.get('/leads', { params: { limit: 100 } });
          if (res.success) {
            setLeads(res.data || []);
          }
        } catch (err) {
          console.error('Failed to load leads list', err);
        } finally {
          setLeadsLoading(false);
        }
      };
      fetchLeads();
    }
  }, [leadId]);

  // Sync email draft fields on score load
  useEffect(() => {
    if (score?.emailContext) {
      setEmailSubject(score.emailContext.subjectDraft || '');
      // Fallback message composition if openingHook/pitch parameters are used
      const body = score.emailContext.personalMessage || 
        `${score.emailContext.openingHook || ''}\n\n${score.emailContext.pitch || ''}`;
      setEmailBody(body);
    }
  }, [score]);

  const handleRecalculateScore = async () => {
    try {
      await recalculate();
      toast('AI Lead scoring profile re-evaluated.', 'success', 'Scoring Complete');
    } catch (err: any) {
      toast(err.message || 'AI calculation request failed.', 'error', 'Error');
    }
  };

  const handleGenerateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setDrafting(true);
    try {
      const draftRes = await generateEmailDraft(promptInstruction);
      if (draftRes) {
        setEmailSubject(draftRes.subjectDraft || 'Outreach Inquiry');
        setEmailBody(draftRes.personalMessage || `${draftRes.openingHook || ''}\n\n${draftRes.pitch || ''}`);
        toast('Personalized outreach template updated.', 'success', 'Draft Regenerated');
      }
    } catch (err: any) {
      toast(err.message || 'Draft generation failed.', 'error', 'Error');
    } finally {
      setPromptInstruction('');
      setDrafting(false);
    }
  };

  const handleCopyPitch = () => {
    const fullText = `Subject: ${emailSubject}\n\n${emailBody}`;
    navigator.clipboard.writeText(fullText);
    toast('Email copy copied to clipboard.', 'success', 'Copied');
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'High': return 'text-status-lost bg-status-lost/10 border-status-lost/20';
      case 'Medium': return 'text-status-followup bg-status-followup/10 border-status-followup/20';
      default: return 'text-status-interested bg-status-interested/10 border-status-interested/20';
    }
  };

  // 1. Selector view if no leadId provided
  if (!leadId) {
    return (
      <div className="max-w-xl mx-auto space-y-6 text-left py-12 animate-slide-in">
        <div className="bg-card border border-card-border p-8 rounded-2xl shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <Brain className="w-12 h-12 text-primary mx-auto animate-pulse" />
            <h2 className="text-xl font-bold font-brand tracking-tight">AI Lead Qualification Center</h2>
            <p className="text-xs text-muted-foreground">Select a business profile to calculate qualification metrics, identify pain points, and generate cold email templates.</p>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); navigate(`/leads/${selectedLeadId}/ai-score`); }} className="space-y-4">
            <div className="space-y-1.5 text-xs font-semibold text-muted-foreground">
              <label className="text-[10px] font-bold uppercase tracking-wider">Select Business Profile</label>
              {leadsLoading ? (
                <div className="h-10 border border-card-border rounded-lg bg-background flex items-center justify-center text-xs">
                  <span>Querying active databases...</span>
                </div>
              ) : (
                <select
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  required
                >
                  <option value="">Choose profile...</option>
                  {leads.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.businessName} ({l.category || 'Local lead'})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="submit"
              disabled={!selectedLeadId}
              className="w-full inline-flex justify-center items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-xs font-semibold rounded-lg shadow transition-colors cursor-pointer"
            >
              <Play size={14} /> Open AI Profile
            </button>
          </form>
        </div>
      </div>
    );
  }

  // 2. Loading state shimmers
  if (leadLoading || scoreLoading) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-10 bg-card border border-card-border rounded-xl w-1/3" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-44 bg-card border border-card-border rounded-xl" />
          <div className="h-44 bg-card border border-card-border rounded-xl animate-pulse" />
          <div className="h-44 bg-card border border-card-border rounded-xl" />
        </div>
        <div className="h-96 bg-card border border-card-border rounded-xl" />
      </div>
    );
  }

  // 3. Error Alert panel
  if (leadError || scoreError) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-status-lost/20 bg-status-lost/5 rounded-xl text-center space-y-4 max-w-lg mx-auto">
        <AlertTriangle size={36} className="text-status-lost animate-bounce" />
        <h3 className="text-lg font-bold font-brand">AI Analysis Error</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{leadError || scoreError}</p>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/leads')}
            className="px-4 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg"
          >
            Back to Leads
          </button>
          <button
            onClick={recalculate}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg shadow"
          >
            <RefreshCw size={14} /> Re-run Scorer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* 1. Header Navigation and Basic details */}
      <div className="flex flex-col gap-4 border-b border-card-border pb-5">
        <button 
          onClick={() => navigate(`/leads/${leadId}`)}
          className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors self-start"
        >
          <ArrowLeft size={12} /> Back to Lead Profile
        </button>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold font-brand tracking-tight">{lead?.businessName}</h2>
            <p className="text-xs text-muted-foreground">
              Category: <span className="font-semibold text-foreground">{lead?.category || 'N/A'}</span>
              <span className="mx-2">•</span>
              Site: <span className="font-semibold text-primary">{lead?.website || 'No website'}</span>
            </p>
          </div>

          <button 
            onClick={handleRecalculateScore}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-colors shadow cursor-pointer"
          >
            <RefreshCw size={12} /> Sync AI Profile
          </button>
        </div>
      </div>

      {/* 2. Top Score Ring Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Overall Score */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm text-center flex flex-col justify-center items-center space-y-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">AI Overall Qualification</p>
          <div className="w-24 h-24 rounded-full border-8 border-primary flex items-center justify-center">
            <span className="text-3xl font-extrabold text-primary font-brand">{score?.score || 0}</span>
          </div>
          <span className="text-[10px] text-muted-foreground">Lead prioritization score</span>
        </div>

        {/* Priority Rank */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm text-center flex flex-col justify-center items-center space-y-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase font-sans">Priority Status</p>
          <span className={`inline-flex px-4 py-1.5 rounded-full text-sm font-bold border ${getPriorityColor(score?.priority || 'Low')}`}>
            {score?.priority || 'Low'}
          </span>
          <span className="text-[10px] text-muted-foreground">Outreach tier</span>
        </div>

        {/* Scraper Gaps Indicator */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm text-center flex flex-col justify-center items-center space-y-3">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Detected Gaps</p>
          <h3 className="text-3xl font-extrabold font-brand text-status-lost">
            {score?.painPoints?.length || 0}
          </h3>
          <span className="text-[10px] text-muted-foreground">Technical / SEO Gaps</span>
        </div>

      </div>

      {/* 3. Opportunity, Strategy and Email Outreach Draft Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Pain Points & Recommended Strategies */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Pain Points Details */}
          <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <AlertCircle size={14} className="text-status-lost" />
              Scraped Vulnerabilities & Gaps
            </h3>
            
            {score?.painPoints && score.painPoints.length > 0 ? (
              <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-2.5 leading-relaxed font-semibold">
                {score.painPoints.map((point, index) => (
                  <li key={index} className="marker:text-status-lost">{point}</li>
                ))}
              </ul>
            ) : (
              <div className="p-3 border border-dashed border-card-border rounded-xl text-center text-xs text-muted-foreground/60">
                <ShieldCheck size={20} className="text-status-interested mx-auto mb-1" />
                No technical pain points identified by the analyzer.
              </div>
            )}
          </div>

          {/* Value Prop & Recommended Strategy */}
          <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4 text-xs">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary animate-pulse" />
              Recommended Value Proposition
            </h3>
            <div className="space-y-4">
              <div className="p-3.5 border border-card-border bg-muted/20 rounded-xl leading-relaxed text-muted-foreground font-semibold text-left">
                {score?.valueProposition || 'No strategy computed.'}
              </div>
              
              {score?.recommendedStrategy && (
                <div className="space-y-1 text-left">
                  <span className="font-bold text-muted-foreground">Approach Strategy:</span>
                  <p className="leading-relaxed text-muted-foreground font-medium">{score.recommendedStrategy}</p>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Right Column: AI Outreach Email Generation Launcher */}
        <div className="space-y-6">
          
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-5 text-left border-primary/20 bg-primary/5">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-primary/10 rounded-xl text-primary border border-primary/20">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground font-brand">Dedicated AI Email Generator</h3>
                <p className="text-[11px] text-muted-foreground font-medium">Personalized B2B Cold Outreach Module</p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed font-normal">
              Launch the specialized AI Email Generation Workstation for <span className="font-bold text-foreground">{lead?.businessName || 'this business'}</span>. Automatically passes Website Audit scores, SSL details, and AI Qualification gaps into your prompt.
            </p>

            <div className="space-y-2 pt-2 border-t border-card-border">
              <div className="p-3 border border-card-border rounded-xl bg-background text-[11px] text-muted-foreground space-y-1">
                <span className="font-bold text-foreground block">Auto-Loaded Audit Profile:</span>
                <p className="line-clamp-2">{score?.valueProposition || 'Website Audit & Qualification Data Ready'}</p>
              </div>

              <button
                type="button"
                onClick={() => navigate(`/ai-email/new?leadId=${lead?._id || leadId}`)}
                className="w-full inline-flex justify-center items-center gap-2 px-4 py-3 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
              >
                <Sparkles size={15} />
                Generate Outreach Email
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default AiIntelligence;
