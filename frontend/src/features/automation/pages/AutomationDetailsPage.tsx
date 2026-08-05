import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, Edit3, Play, Pause, Users, Layers, Clock, CheckCircle2, AlertCircle
} from 'lucide-react';
import { useEmailAutomation, EmailSequence } from '../../../hooks/useEmailAutomation';
import EnrollLeadsModal from '../components/EnrollLeadsModal';
import { useToast } from '../../../components/Toast';

const AutomationDetailsPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { getSequenceById, toggleSequenceStatus, loading } = useEmailAutomation();

  const [sequence, setSequence] = useState<EmailSequence | null>(null);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);

  const loadDetails = async () => {
    if (!id) return;
    const seq = await getSequenceById(id);
    if (seq) setSequence(seq);
  };

  useEffect(() => {
    loadDetails();
  }, [id]);

  const handleToggle = async () => {
    if (!sequence) return;
    try {
      const updated = await toggleSequenceStatus(sequence._id);
      setSequence(updated);
      toast(`Sequence is now ${updated.status.toUpperCase()}`, 'success', 'Status Updated');
    } catch (err: any) {
      toast(err.message || 'Toggle failed', 'error', 'Error');
    }
  };

  if (loading || !sequence) {
    return (
      <div className="space-y-4 p-8 animate-pulse text-left">
        <div className="h-8 w-64 bg-card rounded-xl" />
        <div className="h-44 bg-card rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/automation')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to Automation Dashboard
          </button>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold font-brand tracking-tight">{sequence.title}</h2>
            <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${sequence.status === 'active' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-followup/10 text-status-followup border-status-followup/20'}`}>
              {sequence.status.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="flex gap-2 self-stretch sm:self-auto">
          <button
            onClick={handleToggle}
            className={`flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl shadow transition-all cursor-pointer ${sequence.status === 'active' ? 'bg-status-followup text-white' : 'bg-primary text-white'}`}
          >
            {sequence.status === 'active' ? <Pause size={14} /> : <Play size={14} />}
            {sequence.status === 'active' ? 'Pause Automation' : 'Activate Sequence'}
          </button>

          <button
            onClick={() => setEnrollModalOpen(true)}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
          >
            <Users size={15} />
            Enroll Leads
          </button>

          <button
            onClick={() => navigate(`/automation/${sequence._id}/edit`)}
            className="p-2 border border-card-border hover:bg-muted rounded-xl transition-all"
            title="Edit Sequence Flow"
          >
            <Edit3 size={15} />
          </button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase text-muted-foreground block">Category</span>
          <p className="text-sm font-bold text-foreground font-brand">{sequence.category}</p>
        </div>
        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase text-muted-foreground block">Sequence Steps</span>
          <p className="text-xl font-bold text-primary font-brand">{sequence.steps?.length || 0} Steps</p>
        </div>
        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase text-muted-foreground block">Total Enrolled</span>
          <p className="text-xl font-bold text-foreground font-brand">{sequence.enrolledCount || 0}</p>
        </div>
        <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase text-muted-foreground block">Completed Leads</span>
          <p className="text-xl font-bold text-status-interested font-brand">{sequence.completedCount || 0}</p>
        </div>
      </div>

      {/* Step Flow List */}
      <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-4 text-left">
        <h3 className="text-sm font-bold text-foreground font-brand flex items-center gap-2 border-b border-card-border pb-3">
          <Layers size={16} className="text-primary" />
          Sequence Steps Flow
        </h3>

        <div className="space-y-3">
          {sequence.steps.map((step, idx) => (
            <div key={idx} className="p-3.5 border border-card-border rounded-xl bg-background flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center">
                  {idx + 1}
                </span>
                <div>
                  <h4 className="font-bold text-foreground text-xs">{step.type.toUpperCase()}</h4>
                  <p className="text-[11px] text-muted-foreground line-clamp-1">
                    {step.type === 'wait' ? `Delay ${step.config?.delayAmount} ${step.config?.delayUnit}` : step.config?.subjectPattern || 'Sequence Step'}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Enroll Modal */}
      <EnrollLeadsModal
        isOpen={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        onSuccess={loadDetails}
        sequenceId={sequence._id}
      />

    </div>
  );
};

export default AutomationDetailsPage;
