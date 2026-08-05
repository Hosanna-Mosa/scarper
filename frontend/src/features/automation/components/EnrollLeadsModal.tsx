import React, { useEffect, useState } from 'react';
import { 
  X, Users, Play, CheckSquare, Square, Search, Sparkles
} from 'lucide-react';
import { useEmailAutomation, EmailSequence } from '../../../hooks/useEmailAutomation';
import { useEmailOutreach } from '../../../hooks/useEmailOutreach';
import { useToast } from '../../../components/Toast';

interface EnrollLeadsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  sequenceId?: string;
}

const EnrollLeadsModal: React.FC<EnrollLeadsModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  sequenceId
}) => {
  const { toast } = useToast();
  const { enrollLeads, getSequences, loading: enrollLoading } = useEmailAutomation();
  const { getRecipients } = useEmailOutreach();

  const [sequences, setSequences] = useState<EmailSequence[]>([]);
  const [selectedSeqId, setSelectedSeqId] = useState(sequenceId || '');
  const [recipients, setRecipients] = useState<any[]>([]);
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (isOpen) {
      getSequences({ status: 'active' }).then((seqs) => {
        setSequences(seqs || []);
        if (!selectedSeqId && seqs && seqs.length > 0) {
          setSelectedSeqId(seqs[0]._id);
        }
      });
      getRecipients({}).then((data) => {
        setRecipients(data || []);
        if (data && data.length > 0) {
          setSelectedLeadIds(data.map((r: any) => r._id));
        }
      });
    }
  }, [isOpen, sequenceId]);

  if (!isOpen) return null;

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedLeadIds.length === filteredRecipients.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(filteredRecipients.map((r) => r._id));
    }
  };

  const filteredRecipients = recipients.filter((r) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (r.businessName || '').toLowerCase().includes(term) ||
      (r.category || '').toLowerCase().includes(term) ||
      (r.city || '').toLowerCase().includes(term)
    );
  });

  const handleEnrollSubmit = async () => {
    if (!selectedSeqId) {
      toast('Please select an active automation sequence.', 'error', 'No Sequence');
      return;
    }
    if (selectedLeadIds.length === 0) {
      toast('Please select at least one lead recipient.', 'error', 'No Leads');
      return;
    }

    try {
      const res = await enrollLeads(selectedSeqId, selectedLeadIds);
      if (res && res.success) {
        toast(`Enrolled ${res.count} leads into sequence.`, 'success', 'Enrollment Success');
        if (onSuccess) onSuccess();
        onClose();
      }
    } catch (err: any) {
      toast(err.message || 'Enrollment failed', 'error', 'Error');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 text-left animate-fade-in">
      <div className="bg-card border border-card-border rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-5 border-b border-card-border flex justify-between items-center bg-muted/20">
          <div>
            <h3 className="text-base font-bold font-brand text-foreground flex items-center gap-2">
              <Play className="w-5 h-5 text-primary" />
              Enroll Leads in Automated Sequence
            </h3>
            <p className="text-xs text-muted-foreground font-semibold">
              Selected leads will be automatically enrolled into the chosen sequence flow.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs flex-1">
          
          {/* Sequence Picker */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase text-muted-foreground block">Select Active Sequence</label>
            <select
              value={selectedSeqId}
              onChange={(e) => setSelectedSeqId(e.target.value)}
              className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold text-foreground focus:outline-none"
            >
              {sequences.map((seq) => (
                <option key={seq._id} value={seq._id}>
                  {seq.title} ({seq.steps?.length || 0} steps &bull; {seq.category})
                </option>
              ))}
            </select>
          </div>

          {/* Lead Search & Select Table */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">
                Target CRM Leads ({selectedLeadIds.length} selected)
              </label>
              <button
                type="button"
                onClick={toggleSelectAll}
                className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
              >
                {selectedLeadIds.length === filteredRecipients.length ? <CheckSquare size={13} /> : <Square size={13} />}
                Select All ({filteredRecipients.length})
              </button>
            </div>

            <div className="relative">
              <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
              <input
                type="text"
                placeholder="Filter leads by business name, category, or city..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-card-border rounded-xl bg-background focus:outline-none"
              />
            </div>

            <div className="max-h-56 overflow-y-auto border border-card-border rounded-xl bg-background divide-y divide-card-border">
              {filteredRecipients.map((lead) => (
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
                  <span className="text-[10px] text-muted-foreground font-mono">{lead.email || 'Ready'}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-card-border flex justify-between items-center bg-muted/20">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-card-border rounded-xl font-bold text-muted-foreground hover:bg-muted"
          >
            Cancel
          </button>

          <button
            onClick={handleEnrollSubmit}
            disabled={enrollLoading || selectedLeadIds.length === 0}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <Play size={14} />
            {enrollLoading ? 'Enrolling...' : `Enroll ${selectedLeadIds.length} Leads Now`}
          </button>
        </div>

      </div>
    </div>
  );
};

export default EnrollLeadsModal;
