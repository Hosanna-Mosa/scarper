import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Plus, Trash2, Copy, ArrowUp, ArrowDown, 
  Sparkles, Calendar
} from 'lucide-react';
import { useCampaigns, CampaignStep } from '../../../hooks/useCampaigns';
import { useToast } from '../../../components/Toast';

const CampaignNew: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { createCampaign } = useCampaigns();

  // Basic settings
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sequence sequence builder state
  const [steps, setSteps] = useState<CampaignStep[]>([
    {
      subject: 'Outreach Opportunity - [businessName]',
      body: 'Hello team,\n\nI was looking at [businessName] and noticed some areas of improvement on your website [website] that could boost your overall SEO ranking.\n\nWould you be open to a quick chat next week?\n\nBest regards,\nCRM Admin',
      delayDays: 0
    }
  ]);

  const handleAddStep = () => {
    setSteps(prev => [
      ...prev,
      {
        subject: 'Re: Quick follow up on [businessName]',
        body: 'Hi there,\n\nJust checking if you received my previous email regarding [website]. We noticed you have some meta tag issues that are easy to fix.\n\nLet me know if you would like me to send over our diagnostic audit report.\n\nBest regards,\nCRM Admin',
        delayDays: 3
      }
    ]);
    toast('Added step to follow-up sequence.', 'success', 'Step Added');
  };

  const handleRemoveStep = (index: number) => {
    if (steps.length === 1) {
      toast('A campaign sequence requires at least one email step.', 'error', 'Action Blocked');
      return;
    }
    setSteps(prev => prev.filter((_, i) => i !== index));
    toast('Outreach step removed.', 'success', 'Step Removed');
  };

  const handleDuplicateStep = (index: number) => {
    const target = steps[index];
    const newStep = { ...target, subject: `${target.subject} (Copy)` };
    setSteps(prev => {
      const copy = [...prev];
      copy.splice(index + 1, 0, newStep);
      return copy;
    });
    toast('Outreach step duplicated.', 'success', 'Step Duplicated');
  };

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === steps.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    setSteps(prev => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIndex];
      copy[targetIndex] = temp;
      return copy;
    });
  };

  const handleStepChange = (index: number, field: keyof CampaignStep, value: any) => {
    setSteps(prev => prev.map((step, i) => i === index ? { ...step, [field]: value } : step));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setIsSubmitting(true);
    try {
      await createCampaign(name, description, steps);
      toast('Campaign sequence created successfully.', 'success', 'Created');
      navigate('/campaigns');
    } catch (err: any) {
      toast(err.message || 'Failed to save campaign.', 'error', 'Error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 text-left max-w-4xl mx-auto animate-slide-in">
      
      {/* 1. Header */}
      <div className="flex items-center gap-2 pb-4 border-b border-card-border">
        <button 
          onClick={() => navigate('/campaigns')}
          className="p-2 border border-card-border hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg transition-colors"
        >
          <ArrowLeft size={14} />
        </button>
        <div>
          <h2 className="text-xl font-bold font-brand tracking-tight">Create Email Campaign</h2>
          <p className="text-xs text-muted-foreground font-semibold">Define campaign profiles and build custom outreach templates.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* 2. Metadata configuration */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4 text-xs font-semibold text-muted-foreground">
          <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Campaign Profile Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-wider">Campaign Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Google Maps Cafe Owners Cold Outreach"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2.5 border border-card-border rounded-lg bg-background text-foreground focus:outline-none focus:border-primary"
              />
            </div>
            
            <div className="space-y-1.5 col-span-1 md:col-span-2">
              <label className="text-[10px] font-bold uppercase tracking-wider">Description</label>
              <textarea
                rows={2}
                placeholder="Briefly describe the campaign target audience..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-2.5 border border-card-border rounded-lg bg-background text-foreground focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* 3. Sequence Visual Editor */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Visual Sequence Builder</h3>
            <button
              type="button"
              onClick={handleAddStep}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-lg transition-colors cursor-pointer"
            >
              <Plus size={12} /> Add Step
            </button>
          </div>

          {/* Placeholding tips alert */}
          <div className="p-3.5 border border-card-border bg-card rounded-xl text-[10px] text-muted-foreground leading-relaxed flex gap-2 items-start">
            <Sparkles size={16} className="text-primary shrink-0 animate-pulse mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold text-foreground">Dynamic Fields Supported:</span>
              <p>Customize email content with dynamic parameters that resolve per lead: <code className="text-primary bg-primary/5 px-1 rounded font-bold">[businessName]</code>, <code className="text-primary bg-primary/5 px-1 rounded font-bold">[website]</code>, <code className="text-primary bg-primary/5 px-1 rounded font-bold">[rating]</code>, <code className="text-primary bg-primary/5 px-1 rounded font-bold">[reviewsCount]</code>, <code className="text-primary bg-primary/5 px-1 rounded font-bold">[painPoints]</code>, and <code className="text-primary bg-primary/5 px-1 rounded font-bold">[valueProposition]</code>.</p>
            </div>
          </div>

          <div className="space-y-4">
            {steps.map((step, idx) => (
              <div key={idx} className="relative bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4 text-xs font-semibold text-muted-foreground animate-slide-in">
                
                {/* Step Header */}
                <div className="flex justify-between items-center border-b border-card-border pb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-foreground">Step {idx + 1} Outreach email</span>
                  </div>

                  {/* Ordering & delete controls */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveStep(idx, 'up')}
                      className="p-1 hover:bg-muted text-muted-foreground disabled:opacity-30 rounded"
                    >
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={idx === steps.length - 1}
                      onClick={() => handleMoveStep(idx, 'down')}
                      className="p-1 hover:bg-muted text-muted-foreground disabled:opacity-30 rounded"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateStep(idx)}
                      className="p-1 hover:bg-muted text-muted-foreground rounded"
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveStep(idx)}
                      className="p-1 hover:bg-status-lost/10 text-status-lost rounded"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {/* Delay configuration (skip for step 1) */}
                {idx > 0 && (
                  <div className="flex items-center gap-2 p-2.5 bg-muted/20 border border-card-border rounded-lg max-w-xs">
                    <Calendar size={14} className="text-primary" />
                    <span className="text-[10px]">Delay before send:</span>
                    <input
                      type="number"
                      required
                      min={1}
                      value={step.delayDays}
                      onChange={(e) => handleStepChange(idx, 'delayDays', parseInt(e.target.value) || 1)}
                      className="w-12 text-center border border-card-border rounded bg-background py-0.5 text-foreground text-xs font-bold"
                    />
                    <span className="text-[10px]">days</span>
                  </div>
                )}

                {/* Email Inputs */}
                <div className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider">Email Subject</label>
                    <input
                      type="text"
                      required
                      value={step.subject}
                      onChange={(e) => handleStepChange(idx, 'subject', e.target.value)}
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider">Email Message Body</label>
                    <textarea
                      required
                      rows={5}
                      value={step.body}
                      onChange={(e) => handleStepChange(idx, 'body', e.target.value)}
                      className="w-full p-2.5 border border-card-border rounded-lg bg-background text-foreground focus:outline-none whitespace-pre-wrap leading-relaxed"
                    />
                  </div>
                </div>

              </div>
            ))}
          </div>
        </div>

        {/* 4. Form Actions */}
        <div className="flex justify-end gap-3 font-bold text-xs pt-4 border-t border-card-border">
          <button
            type="button"
            onClick={() => navigate('/campaigns')}
            className="px-4 py-2.5 border border-card-border rounded-lg hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !name.trim()}
            className="px-4 py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white rounded-lg shadow transition-colors cursor-pointer"
          >
            {isSubmitting ? 'Creating campaign...' : 'Publish Campaign'}
          </button>
        </div>

      </form>

    </div>
  );
};

export default CampaignNew;
