import React, { useState, useEffect } from 'react';
import { 
  X, Check, Users, Sparkles, Eye, Layers, FileText, ArrowRight, CheckSquare, Square
} from 'lucide-react';
import { useEmailOutreach } from '../../../hooks/useEmailOutreach';
import { useEmailTemplates, EmailTemplate } from '../../../hooks/useEmailTemplates';
import { useToast } from '../../../components/Toast';

interface BulkPrepModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  preselectedLeadIds?: string[];
}

const BulkPrepModal: React.FC<BulkPrepModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  preselectedLeadIds = []
}) => {
  const { toast } = useToast();
  const { getRecipients, bulkPrepareDrafts, loading: prepLoading } = useEmailOutreach();
  const { templates, fetchTemplates } = useEmailTemplates();

  const [recipients, setRecipients] = useState<any[]>([]);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>(preselectedLeadIds);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  const [subjectPattern, setSubjectPattern] = useState('Outreach Inquiry for {{business_name}}');
  const [bodyPattern, setBodyPattern] = useState(
    'Hi,\n\nI was reviewing {{business_name}} ({{website}}) in {{city}} and noticed an opportunity to expand your {{category}} client inquiries.\n\nOffer: {{offer}}\n\nCTA: {{cta}}\n\nBest regards,\nTriozen Tech Team'
  );
  const [offer, setOffer] = useState('Free website audit & local lead growth consultation');
  const [cta, setCta] = useState('Reply to schedule a quick 10-minute demo call');

  const [activeStep, setActiveStep] = useState<1 | 2>(1); // 1: Select Leads & Template, 2: Preview & Confirm

  useEffect(() => {
    if (isOpen) {
      fetchTemplates();
      getRecipients({}).then((data) => {
        setRecipients(data || []);
        if (preselectedLeadIds.length > 0) {
          setSelectedLeadIds(preselectedLeadIds);
        } else if (data && data.length > 0) {
          setSelectedLeadIds(data.map((r: any) => r._id));
        }
      });
    }
  }, [isOpen, fetchTemplates, getRecipients]);

  if (!isOpen) return null;

  const handleTemplateChange = (id: string) => {
    setSelectedTemplateId(id);
    const tmpl = templates.find((t) => t._id === id);
    if (tmpl) {
      setSubjectPattern(tmpl.subjectPattern);
      setBodyPattern(tmpl.bodyPattern);
    }
  };

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedLeadIds.length === recipients.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(recipients.map((r) => r._id));
    }
  };

  // Preview Sample Calculation for first selected lead
  const sampleLead = recipients.find((r) => selectedLeadIds.includes(r._id)) || recipients[0] || {
    businessName: 'Triozen Dental Care',
    category: 'Dental Clinic',
    city: 'Bhimavaram',
    website: 'https://triozendental.com',
    ownerName: 'Dr. Ramesh'
  };

  const mergeVariables = (text: string, leadData: any) => {
    return text
      .replace(/\{\{business_name\}\}/gi, leadData.businessName || 'Valued Business')
      .replace(/\{\{owner_name\}\}/gi, leadData.contactPerson || leadData.ownerName || 'Business Manager')
      .replace(/\{\{category\}\}/gi, leadData.category || 'Local Service')
      .replace(/\{\{city\}\}/gi, leadData.city || leadData.address || 'Local Region')
      .replace(/\{\{website\}\}/gi, leadData.website || 'N/A')
      .replace(/\{\{offer\}\}/gi, offer)
      .replace(/\{\{cta\}\}/gi, cta);
  };

  const previewSubject = mergeVariables(subjectPattern, sampleLead);
  const previewBody = mergeVariables(bodyPattern, sampleLead);

  const handleExecuteBulkPrepare = async () => {
    if (selectedLeadIds.length === 0) {
      toast('Please select at least one recipient lead.', 'error', 'No Recipients');
      return;
    }
    try {
      const res = await bulkPrepareDrafts({
        leadIds: selectedLeadIds,
        templateId: selectedTemplateId || undefined,
        subjectPattern,
        bodyPattern,
        offer,
        cta,
        labels: ['Prepared Bulk Outreach']
      });
      if (res && res.success) {
        toast(`Prepared ${res.count} emails into READY status for outreach.`, 'success', 'Bulk Preparation Complete');
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      toast(err.message || 'Bulk preparation failed', 'error', 'Error');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in text-left">
      <div className="bg-card border border-card-border rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-card-border flex justify-between items-center bg-muted/20">
          <div>
            <h3 className="text-base font-bold font-brand text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Bulk Email Preparation & Variable Merging
            </h3>
            <p className="text-xs text-muted-foreground font-semibold">
              Prepare outreach emails for multiple leads into 'READY' status. No emails are sent in this step.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg">
            <X size={18} />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="grid grid-cols-2 border-b border-card-border text-xs font-bold bg-background">
          <button
            onClick={() => setActiveStep(1)}
            className={`py-2.5 text-center border-r border-card-border transition-all ${activeStep === 1 ? 'bg-primary/10 text-primary border-b-2 border-b-primary' : 'text-muted-foreground'}`}
          >
            1. Select Recipients & Formula ({selectedLeadIds.length} leads)
          </button>

          <button
            onClick={() => setActiveStep(2)}
            className={`py-2.5 text-center transition-all ${activeStep === 2 ? 'bg-primary/10 text-primary border-b-2 border-b-primary' : 'text-muted-foreground'}`}
          >
            2. Variable Merging Preview & Confirm
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          
          {activeStep === 1 ? (
            <div className="space-y-5">
              
              {/* Template Formula Picker */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Select Outreach Template</label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
                >
                  <option value="">Custom Outreach Formula</option>
                  {templates.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.title} ({t.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Subject & Body Pattern Edit */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Subject Pattern</label>
                  <input
                    type="text"
                    value={subjectPattern}
                    onChange={(e) => setSubjectPattern(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground font-mono text-xs focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Body Pattern</label>
                  <textarea
                    rows={4}
                    value={bodyPattern}
                    onChange={(e) => setBodyPattern(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background text-foreground font-mono text-xs focus:outline-none leading-relaxed"
                  />
                </div>
              </div>

              {/* Recipients Selection Table */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                    Select Target Lead Recipients ({selectedLeadIds.length} / {recipients.length} selected)
                  </label>
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
                  >
                    {selectedLeadIds.length === recipients.length ? <CheckSquare size={13} /> : <Square size={13} />}
                    Select All
                  </button>
                </div>

                <div className="max-h-44 overflow-y-auto border border-card-border rounded-xl bg-background divide-y divide-card-border">
                  {recipients.map((lead) => (
                    <div
                      key={lead._id}
                      onClick={() => toggleSelectLead(lead._id)}
                      className="p-2.5 flex items-center justify-between hover:bg-muted/40 transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedLeadIds.includes(lead._id)}
                          onChange={() => {}}
                          className="rounded border-card-border text-primary"
                        />
                        <div>
                          <span className="font-bold text-foreground text-xs">{lead.businessName}</span>
                          <span className="text-[10px] text-muted-foreground ml-2">({lead.category || 'Lead'}) &bull; {lead.city || 'Local'}</span>
                        </div>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">{lead.email || 'Email Ready'}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ) : (
            /* Step 2: Live Variable Merging Preview */
            <div className="space-y-4">
              <div className="p-3 border border-primary/20 bg-primary/5 rounded-xl text-xs space-y-1">
                <span className="font-bold text-foreground block">Merged Variables Preview (Sample Lead: {sampleLead.businessName})</span>
                <p className="text-[11px] text-muted-foreground">
                  The system will automatically substitute variable tokens for all {selectedLeadIds.length} selected leads upon bulk preparation.
                </p>
              </div>

              <div className="p-5 border border-card-border rounded-xl bg-muted/10 space-y-3 font-sans">
                <div className="border-b border-card-border pb-2">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase block">Preview Subject</span>
                  <h4 className="font-bold text-foreground text-xs">{previewSubject}</h4>
                </div>

                <div className="whitespace-pre-wrap text-muted-foreground font-semibold text-xs leading-relaxed">
                  {previewBody}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-card-border flex justify-between items-center bg-muted/20">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-card-border rounded-xl font-bold text-muted-foreground hover:bg-muted"
          >
            Cancel
          </button>

          {activeStep === 1 ? (
            <button
              onClick={() => setActiveStep(2)}
              disabled={selectedLeadIds.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-xs font-bold rounded-xl shadow cursor-pointer disabled:opacity-50"
            >
              Preview Merged Variables
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              onClick={handleExecuteBulkPrepare}
              disabled={prepLoading}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Sparkles size={15} />
              {prepLoading ? 'Preparing Bulk Emails...' : `Prepare ${selectedLeadIds.length} Emails (Ready Status)`}
            </button>
          )}
        </div>

      </div>
    </div>
  );
};

export default BulkPrepModal;
