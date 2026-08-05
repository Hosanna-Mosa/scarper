import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, Save, Plus, Trash2, Edit3, Clock, Mail, GitBranch, 
  Play, StopCircle, Sparkles, Layers, Check, X, ChevronDown
} from 'lucide-react';
import { useEmailAutomation, SequenceStep, EmailSequence } from '../../../hooks/useEmailAutomation';
import { useToast } from '../../../components/Toast';

const STEP_TYPES = [
  { type: 'send_email', label: 'Send Email', icon: Mail, desc: 'Dispatch initial outreach email copy' },
  { type: 'wait', label: 'Wait / Delay', icon: Clock, desc: 'Pause execution for min / hrs / days' },
  { type: 'condition', label: 'Condition Branch', icon: GitBranch, desc: 'Branch based on lead status' },
  { type: 'follow_up', label: 'Send Follow-up', icon: Mail, desc: 'Send secondary outreach follow-up' },
  { type: 'end', label: 'End Sequence', icon: StopCircle, desc: 'Complete automation flow' }
];

const SequenceBuilderPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { createSequence, updateSequence, getSequenceById, loading } = useEmailAutomation();

  const [title, setTitle] = useState('New Automated Outreach Flow');
  const [description, setDescription] = useState('Drip outreach sequence for qualified local leads.');
  const [category, setCategory] = useState('Cold Outreach');
  const [triggerRule, setTriggerRule] = useState<any>('manual_start');
  const [stopRules, setStopRules] = useState<string[]>(['lead_replied', 'lead_converted']);
  const [maxAttempts, setMaxAttempts] = useState(3);

  const [steps, setSteps] = useState<SequenceStep[]>([
    { id: 'step-1', type: 'start', config: {} },
    { id: 'step-2', type: 'send_email', config: { subjectPattern: 'Outreach to {{business_name}}', bodyPattern: 'Hi {{owner_name}},\n\nI was reviewing {{business_name}} in {{city}}...' } },
    { id: 'step-3', type: 'wait', config: { delayAmount: 1, delayUnit: 'days' } },
    { id: 'step-4', type: 'follow_up', config: { subjectPattern: 'Re: Outreach to {{business_name}}', bodyPattern: 'Following up on my previous email...' } },
    { id: 'step-5', type: 'end', config: {} }
  ]);

  // Step Edit Modal
  const [editingStep, setEditingStep] = useState<SequenceStep | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editDelayAmount, setEditDelayAmount] = useState(1);
  const [editDelayUnit, setEditDelayUnit] = useState<any>('days');

  useEffect(() => {
    if (id && id !== 'new') {
      getSequenceById(id).then((seq) => {
        if (seq) {
          setTitle(seq.title);
          setDescription(seq.description || '');
          setCategory(seq.category || 'Cold Outreach');
          setTriggerRule(seq.triggerRule);
          setStopRules(seq.stopRules || []);
          setMaxAttempts(seq.maxAttempts || 3);
          setSteps(seq.steps || []);
        }
      });
    }
  }, [id, getSequenceById]);

  const handleAddStep = (type: string) => {
    const newStep: SequenceStep = {
      id: `step-${Date.now()}`,
      type: type as any,
      config: type === 'wait' ? { delayAmount: 1, delayUnit: 'days' } : {
        subjectPattern: 'Follow-up to {{business_name}}',
        bodyPattern: 'Hi {{owner_name}},\n\nJust checking in...'
      }
    };
    // Insert before last 'end' step if exists
    const endIdx = steps.findIndex((s) => s.type === 'end');
    if (endIdx !== -1) {
      const copy = [...steps];
      copy.splice(endIdx, 0, newStep);
      setSteps(copy);
    } else {
      setSteps([...steps, newStep]);
    }
  };

  const handleDeleteStep = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (steps.length <= 2) {
      toast('Sequence must contain at least Start and End steps.', 'error', 'Error');
      return;
    }
    setSteps(steps.filter((s) => s.id !== id));
  };

  const openEditStep = (step: SequenceStep) => {
    if (step.type === 'start' || step.type === 'end') return;
    setEditingStep(step);
    setEditSubject(step.config?.subjectPattern || '');
    setEditBody(step.config?.bodyPattern || '');
    setEditDelayAmount(step.config?.delayAmount || 1);
    setEditDelayUnit(step.config?.delayUnit || 'days');
  };

  const handleSaveStepModal = () => {
    if (!editingStep) return;
    const updated = steps.map((s) => {
      if (s.id === editingStep.id) {
        return {
          ...s,
          config: {
            ...s.config,
            subjectPattern: editSubject,
            bodyPattern: editBody,
            delayAmount: editDelayAmount,
            delayUnit: editDelayUnit
          }
        };
      }
      return s;
    });
    setSteps(updated);
    setEditingStep(null);
  };

  const handleSaveSequence = async () => {
    if (!title.trim()) {
      toast('Sequence title is required.', 'error', 'Validation Error');
      return;
    }
    try {
      if (id && id !== 'new') {
        await updateSequence(id, {
          title,
          description,
          category,
          triggerRule,
          stopRules: stopRules as any,
          maxAttempts,
          steps
        });
        toast('Sequence updated.', 'success', 'Saved');
      } else {
        await createSequence({
          title,
          description,
          category,
          triggerRule,
          stopRules: stopRules as any,
          maxAttempts,
          steps,
          status: 'active'
        });
        toast('New Sequence created.', 'success', 'Created');
      }
      navigate('/automation');
    } catch (err: any) {
      toast(err.message || 'Save failed', 'error', 'Error');
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/automation')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to Automation Dashboard
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            {id && id !== 'new' ? 'Edit Sequence Formula' : 'Sequence Visual Builder'}
          </h2>
        </div>

        <button
          onClick={handleSaveSequence}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
        >
          <Save size={15} />
          {loading ? 'Saving...' : 'Save Sequence Formula'}
        </button>
      </div>

      {/* Main Grid: Config (Left) vs Visual Step Flow (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (4 Cols): Sequence Rules & Config */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 text-xs">
            <h3 className="font-bold text-foreground font-brand border-b border-card-border pb-2">
              Sequence Settings & Rules
            </h3>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">Sequence Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold text-foreground focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full p-2 border border-card-border rounded-xl bg-background font-semibold focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">Trigger Rule</label>
              <select
                value={triggerRule}
                onChange={(e) => setTriggerRule(e.target.value as any)}
                className="w-full p-2 border border-card-border rounded-xl bg-background font-semibold focus:outline-none"
              >
                <option value="manual_start">Manual Start / Admin Trigger</option>
                <option value="lead_imported">Lead Imported to CRM</option>
                <option value="lead_qualified">Lead Qualified</option>
                <option value="ai_score_generated">AI Score Generated</option>
                <option value="audit_completed">Website Audit Completed</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">Max Contact Attempts</label>
              <input
                type="number"
                min={1}
                max={10}
                value={maxAttempts}
                onChange={(e) => setMaxAttempts(Number(e.target.value))}
                className="w-full p-2 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
              />
            </div>

          </div>
        </div>

        {/* Right Column (8 Cols): Visual Step Builder Flow */}
        <div className="lg:col-span-8 space-y-5">
          
          <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6 text-left">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <div>
                <h3 className="text-sm font-bold font-brand text-foreground flex items-center gap-2">
                  <GitBranch size={16} className="text-primary" />
                  Visual Step Flow Diagram
                </h3>
                <p className="text-[11px] text-muted-foreground">Click any step card to configure subject patterns, body text, or delay times.</p>
              </div>

              {/* Add Step Dropdown */}
              <div className="flex gap-2">
                {STEP_TYPES.filter(st => st.type !== 'end').map((st) => (
                  <button
                    key={st.type}
                    type="button"
                    onClick={() => handleAddStep(st.type)}
                    className="px-2.5 py-1.5 border border-card-border hover:border-primary/40 bg-background text-[11px] font-bold rounded-lg flex items-center gap-1 hover:text-primary transition-all"
                  >
                    <Plus size={12} />
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Step Nodes Stack */}
            <div className="space-y-4 relative">
              {steps.map((step, idx) => {
                const isStart = step.type === 'start';
                const isEnd = step.type === 'end';
                const isWait = step.type === 'wait';

                return (
                  <div key={step.id} className="relative flex flex-col items-center group">
                    
                    {/* Step Card */}
                    <div
                      onClick={() => openEditStep(step)}
                      className={`w-full p-4 border rounded-2xl transition-all shadow-xs flex items-center justify-between gap-4 ${isStart ? 'bg-primary/10 border-primary/30' : isEnd ? 'bg-muted/30 border-card-border' : isWait ? 'bg-status-followup/10 border-status-followup/30 hover:border-status-followup cursor-pointer' : 'bg-background border-card-border hover:border-primary/40 cursor-pointer'}`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${isStart ? 'bg-primary text-white' : isEnd ? 'bg-muted-foreground/20 text-muted-foreground' : isWait ? 'bg-status-followup text-white' : 'bg-primary/10 text-primary'}`}>
                          {isStart ? <Play size={16} /> : isEnd ? <StopCircle size={16} /> : isWait ? <Clock size={16} /> : <Mail size={16} />}
                        </div>

                        <div>
                          <span className="text-[10px] font-bold uppercase text-muted-foreground block">Step {idx + 1}</span>
                          <h4 className="font-bold text-foreground text-xs font-brand">
                            {isStart ? 'Start Trigger' : isEnd ? 'End Sequence' : isWait ? `Wait ${step.config?.delayAmount || 1} ${step.config?.delayUnit || 'days'}` : step.config?.subjectPattern || step.type.toUpperCase()}
                          </h4>
                          {!isStart && !isEnd && !isWait && (
                            <p className="text-[11px] text-muted-foreground line-clamp-1">
                              {step.config?.bodyPattern || 'Outreach message copy...'}
                            </p>
                          )}
                        </div>
                      </div>

                      {!isStart && !isEnd && (
                        <div className="flex items-center gap-2">
                          <button
                            title="Edit Step Config"
                            onClick={(e) => { e.stopPropagation(); openEditStep(step); }}
                            className="p-1.5 text-muted-foreground hover:text-primary hover:bg-muted rounded-lg transition-colors"
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            title="Delete Step"
                            onClick={(e) => handleDeleteStep(step.id, e)}
                            className="p-1.5 text-muted-foreground hover:text-status-lost hover:bg-muted rounded-lg transition-colors"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Flow Connector Arrow */}
                    {idx < steps.length - 1 && (
                      <div className="h-6 w-0.5 bg-card-border my-1 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                      </div>
                    )}

                  </div>
                );
              })}
            </div>

          </div>

        </div>

      </div>

      {/* Edit Step Modal */}
      {editingStep && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 text-left animate-fade-in">
          <div className="bg-card border border-card-border rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="text-sm font-bold font-brand text-foreground">
                Configure Step ({editingStep.type.toUpperCase()})
              </h3>
              <button onClick={() => setEditingStep(null)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            {editingStep.type === 'wait' ? (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground block">Delay Amount</label>
                    <input
                      type="number"
                      min={1}
                      value={editDelayAmount}
                      onChange={(e) => setEditDelayAmount(Number(e.target.value))}
                      className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground block">Time Unit</label>
                    <select
                      value={editDelayUnit}
                      onChange={(e) => setEditDelayUnit(e.target.value as any)}
                      className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
                    >
                      <option value="minutes">Minutes</option>
                      <option value="hours">Hours</option>
                      <option value="days">Days</option>
                      <option value="weeks">Weeks</option>
                      <option value="business_days">Business Days</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Subject Pattern</label>
                  <input
                    type="text"
                    required
                    value={editSubject}
                    onChange={(e) => setEditSubject(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Body Pattern</label>
                  <textarea
                    rows={6}
                    required
                    value={editBody}
                    onChange={(e) => setEditBody(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background font-mono text-xs focus:outline-none leading-relaxed"
                  />
                </div>
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingStep(null)}
                className="px-4 py-2 border border-card-border rounded-xl font-bold text-muted-foreground hover:bg-muted text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveStepModal}
                className="px-4 py-2 bg-primary text-white font-bold rounded-xl shadow cursor-pointer text-xs"
              >
                Save Step Config
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default SequenceBuilderPage;
