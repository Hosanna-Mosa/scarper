import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Send, Server, CheckCircle2, AlertCircle, Play, Pause, XCircle, 
  RefreshCw, Users, Mail, Clock, ArrowRight, ShieldCheck, FileText, Check, Plus
} from 'lucide-react';
import { useSmtpSending, SmtpQueueStatus, EmailDeliveryItem } from '../../../hooks/useSmtpSending';
import { useEmailOutreach, OutreachDraft } from '../../../hooks/useEmailOutreach';
import { useToast } from '../../../components/Toast';

const SendEmailWorkstation: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { 
    validateSmtpConfig, sendSingle, queueBulk, getQueueStatus, 
    processNextQueueItem, cancelQueue, sending 
  } = useSmtpSending();
  const { getDrafts } = useEmailOutreach();

  const draftIdParam = searchParams.get('draftId');

  // Connection & Transporter Status
  const [smtpConnected, setSmtpConnected] = useState<boolean | null>(null);
  const [smtpConfigInfo, setSmtpConfigInfo] = useState<any>(null);
  const [validatingSmtp, setValidatingSmtp] = useState(false);

  // Ready Drafts List
  const [readyDrafts, setReadyDrafts] = useState<OutreachDraft[]>([]);
  const [totalReadyCount, setTotalReadyCount] = useState<number>(0);
  const [selectedDraftId, setSelectedDraftId] = useState(draftIdParam || '');

  // Manual Email Dispatch State
  const [dispatchMode, setDispatchMode] = useState<'draft' | 'manual'>('draft');
  const [manualRecipient, setManualRecipient] = useState('');
  const [manualSubject, setManualSubject] = useState('');
  const [manualBody, setManualBody] = useState('');

  // Queue State
  const [queueStatus, setQueueStatus] = useState<SmtpQueueStatus | null>(null);
  const [queueRunning, setQueueRunning] = useState(false);

  // Test Connection
  const handleValidateSmtp = async () => {
    setValidatingSmtp(true);
    try {
      const res = await validateSmtpConfig();
      if (res && res.success) {
        setSmtpConnected(true);
        setSmtpConfigInfo(res.config);
        toast('SMTP Server Transporter is verified & ready to send.', 'success', 'SMTP Connected');
      }
    } catch (err: any) {
      setSmtpConnected(false);
      toast(err.message || 'SMTP Connection Failed. Check credentials in Settings/.env', 'error', 'SMTP Error');
    } finally {
      setValidatingSmtp(false);
    }
  };

  const loadReadyDraftsAndQueue = async () => {
    try {
      const [dRes, qData] = await Promise.all([
        getDrafts({ status: 'ready', limit: 1000 }),
        getQueueStatus()
      ]);
      setReadyDrafts(dRes.drafts || []);
      setTotalReadyCount(dRes.pagination?.total || (dRes.drafts ? dRes.drafts.length : 0));
      if (qData) setQueueStatus(qData);
    } catch (err) {
      console.error('Failed to load workstation data', err);
    }
  };

  useEffect(() => {
    handleValidateSmtp();
    loadReadyDraftsAndQueue();
  }, []);

  // Poll Queue Status if running
  useEffect(() => {
    let interval: any = null;
    if (queueRunning) {
      interval = setInterval(async () => {
        const q = await getQueueStatus();
        if (q) {
          setQueueStatus(q);
          if (q.queued === 0 && q.sending === 0) {
            setQueueRunning(false);
            toast('Email queue processing completed.', 'success', 'Queue Finished');
          } else {
            // Process next queued item
            await processNextQueueItem();
          }
        }
      }, 1800); // 1.8s interval per email to respect rate limits
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [queueRunning, getQueueStatus]);

  // Handle Single / Manual Email Dispatch
  const handleSendSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (dispatchMode === 'draft') {
      if (!selectedDraftId) {
        toast('Please select a prepared draft to send.', 'error', 'No Draft Selected');
        return;
      }
      try {
        const delivered = await sendSingle({ draftId: selectedDraftId });
        if (delivered) {
          toast(`Email successfully delivered to ${delivered.recipientEmail}`, 'success', 'Delivered');
          loadReadyDraftsAndQueue();
        }
      } catch (err: any) {
        toast(err.message || 'Send failed', 'error', 'SMTP Send Error');
      }
    } else {
      if (!manualRecipient || !manualSubject || !manualBody) {
        toast('Please fill in recipient email, subject, and message body.', 'error', 'Missing Fields');
        return;
      }
      try {
        const delivered = await sendSingle({
          recipientEmail: manualRecipient,
          subject: manualSubject,
          body: manualBody
        });
        if (delivered) {
          toast(`Custom email delivered successfully to ${delivered.recipientEmail}`, 'success', 'Email Sent');
          setManualRecipient('');
          setManualSubject('');
          setManualBody('');
          loadReadyDraftsAndQueue();
        }
      } catch (err: any) {
        toast(err.message || 'Manual send failed', 'error', 'SMTP Send Error');
      }
    }
  };

  // Handle Enqueue All Ready Drafts
  const handleEnqueueReadyDrafts = async () => {
    if (readyDrafts.length === 0) {
      toast('No prepared drafts available in READY status.', 'error', 'No Drafts');
      return;
    }
    try {
      const res = await queueBulk(readyDrafts.map((d) => d._id));
      if (res && res.success) {
        toast(`Enqueued ${res.count} drafts for sending.`, 'success', 'Enqueued');
        loadReadyDraftsAndQueue();
      }
    } catch (err: any) {
      toast(err.message || 'Enqueuing failed', 'error', 'Error');
    }
  };

  // Handle Start / Pause Queue
  const toggleQueueWorker = () => {
    if (!queueRunning) {
      if ((queueStatus?.queued || 0) === 0) {
        toast('Queue is empty. Enqueue ready drafts first.', 'error', 'Queue Empty');
        return;
      }
      setQueueRunning(true);
      toast('Queue worker started.', 'info', 'Queue Running');
    } else {
      setQueueRunning(false);
      toast('Queue worker paused.', 'info', 'Queue Paused');
    }
  };

  // Handle Cancel Queue
  const handleCancelQueue = async () => {
    try {
      setQueueRunning(false);
      await cancelQueue();
      toast('Queue cancelled.', 'success', 'Cancelled');
      loadReadyDraftsAndQueue();
    } catch (err: any) {
      toast(err.message || 'Cancel failed', 'error', 'Error');
    }
  };

  const selectedDraft = readyDrafts.find((d) => d._id === selectedDraftId);

  // Queue Calculations
  const totalInQueue = queueStatus?.total || 0;
  const deliveredCount = queueStatus?.delivered || 0;
  const queuedCount = queueStatus?.queued || 0;
  const failedCount = queueStatus?.failed || 0;
  const progressPercent = totalInQueue > 0 ? Math.round((deliveredCount / totalInQueue) * 100) : 0;

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Send className="w-5 h-5 text-primary animate-bounce" />
            <h2 className="text-xl font-bold font-brand tracking-tight">SMTP Email Sending Workstation</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Deliver prepared cold outreach emails to local business recipients via verified SMTP credentials.
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => navigate('/email/sent')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl transition-all shadow-sm"
          >
            <CheckCircle2 size={14} className="text-status-interested" />
            Sent Emails Log
          </button>

          <button
            onClick={() => navigate('/email/failed')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3 py-2 bg-card border border-card-border hover:bg-muted text-xs font-bold rounded-xl transition-all shadow-sm"
          >
            <AlertCircle size={14} className="text-status-lost" />
            Failed Emails ({queueStatus?.failed || 0})
          </button>
        </div>
      </div>

      {/* SMTP Transporter Validation Banner */}
      <div className="p-4 bg-card border border-card-border rounded-2xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-xl border ${smtpConnected ? 'bg-status-interested/10 border-status-interested/20 text-status-interested' : 'bg-status-lost/10 border-status-lost/20 text-status-lost'}`}>
            <Server size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-foreground text-xs font-brand">SMTP Server Status:</span>
              <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${smtpConnected ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-status-lost/10 text-status-lost border-status-lost/20'}`}>
                {smtpConnected === null ? 'Testing Connection...' : smtpConnected ? 'CONNECTED & VERIFIED' : 'DISCONNECTED'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">
              Host: <strong className="text-foreground">{smtpConfigInfo?.host || 'smtp.gmail.com'}</strong> &bull; Port: <strong className="text-foreground">{smtpConfigInfo?.port || 587}</strong> &bull; Sender: <strong className="text-foreground">{smtpConfigInfo?.senderEmail || 'Environment Managed'}</strong>
            </p>
          </div>
        </div>

        <button
          onClick={handleValidateSmtp}
          disabled={validatingSmtp}
          className="px-3.5 py-2 border border-card-border hover:bg-muted text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={validatingSmtp ? 'animate-spin' : ''} />
          Test Connection
        </button>
      </div>

      {/* Main Grid: Send Workstation (Left) vs Live Queue Progress (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column (5 Cols): Single / Bulk Dispatch Launcher */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Single / Manual Draft Dispatch Card */}
          <form onSubmit={handleSendSingleSubmit} className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 text-xs">
            <div className="flex justify-between items-center pb-2 border-b border-card-border">
              <h3 className="font-bold text-foreground font-brand flex items-center gap-2">
                <Send size={15} className="text-primary" />
                Single Email Dispatch
              </h3>
              <span className="text-[10px] text-muted-foreground font-semibold">{totalReadyCount} Ready</span>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex border-b border-card-border">
              <button
                type="button"
                onClick={() => setDispatchMode('draft')}
                className={`flex-1 py-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  dispatchMode === 'draft' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Prepared Draft
              </button>
              <button
                type="button"
                onClick={() => setDispatchMode('manual')}
                className={`flex-1 py-1.5 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                  dispatchMode === 'manual' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                Compose Custom Email
              </button>
            </div>

            {/* Mode 1: Select Prepared Draft */}
            {dispatchMode === 'draft' && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Select Prepared Outreach Draft</label>
                  <select
                    value={selectedDraftId}
                    onChange={(e) => setSelectedDraftId(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
                  >
                    <option value="">Choose ready draft...</option>
                    {readyDrafts.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.businessName || 'Business'} – {d.subject}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedDraft && (
                  <div className="p-3 border border-card-border rounded-xl bg-muted/20 space-y-1 text-left">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase block">Recipient & Subject Preview</span>
                    <p className="font-bold text-foreground line-clamp-1">{selectedDraft.subject}</p>
                    <p className="text-[10px] text-muted-foreground">To: {selectedDraft.recipientEmail || selectedDraft.leadId?.email || 'N/A'}</p>
                  </div>
                )}
              </div>
            )}

            {/* Mode 2: Manual Direct Composition */}
            {dispatchMode === 'manual' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Recipient Email Address</label>
                  <input
                    type="email"
                    placeholder="e.g. client@business.com"
                    value={manualRecipient}
                    onChange={(e) => setManualRecipient(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Subject Line</label>
                  <input
                    type="text"
                    placeholder="Enter email subject line..."
                    value={manualSubject}
                    onChange={(e) => setManualSubject(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground block">Email Message Body</label>
                  <textarea
                    rows={4}
                    placeholder="Write your custom email content here..."
                    value={manualBody}
                    onChange={(e) => setManualBody(e.target.value)}
                    className="w-full p-2.5 border border-card-border rounded-xl bg-background font-medium text-foreground focus:outline-none resize-y"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={sending || (dispatchMode === 'draft' ? !selectedDraftId : (!manualRecipient || !manualSubject || !manualBody)) || smtpConnected === false}
              className="w-full inline-flex justify-center items-center gap-2 px-4 py-3 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-xs font-bold rounded-xl shadow-lg shadow-primary/20 transition-all cursor-pointer"
            >
              <Send size={14} className={sending ? 'animate-spin' : ''} />
              {sending ? 'Delivering via SMTP...' : dispatchMode === 'draft' ? 'Send Single Email Now' : 'Send Custom Email Now'}
            </button>
          </form>

          {/* Bulk Enqueue Launcher Card */}
          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 text-xs text-left border-primary/20 bg-primary/5">
            <div className="flex items-center gap-2">
              <Users size={16} className="text-primary" />
              <h3 className="font-bold text-foreground font-brand">Enqueue All Ready Outreach Copies</h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Batch enqueue all <strong className="text-foreground">{totalReadyCount} drafts</strong> currently in <span className="text-status-interested font-bold">READY</span> status into the SMTP queue worker.
            </p>

            <button
              type="button"
              onClick={handleEnqueueReadyDrafts}
              disabled={totalReadyCount === 0}
              className="w-full inline-flex justify-center items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-xs font-bold rounded-xl shadow transition-all cursor-pointer"
            >
              <Plus size={15} />
              Enqueue {totalReadyCount} Drafts into Sending Queue
            </button>
          </div>

        </div>

        {/* Right Column (7 Cols): Live Queue Monitor & Progress Engine */}
        <div className="lg:col-span-7 space-y-5">
          
          <div className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-5 text-left min-h-[520px] flex flex-col justify-between">
            
            <div className="space-y-5">
              
              {/* Header & Controls */}
              <div className="flex justify-between items-center border-b border-card-border pb-3">
                <div>
                  <h3 className="text-sm font-bold font-brand text-foreground flex items-center gap-2">
                    <Clock size={15} className="text-primary" />
                    Live SMTP Sending Queue & Progress Engine
                  </h3>
                  <p className="text-[11px] text-muted-foreground">Throttled dispatch at 1 email per 1.8s to protect domain reputation.</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={toggleQueueWorker}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-xl shadow transition-all cursor-pointer ${queueRunning ? 'bg-status-followup text-white' : 'bg-primary text-white'}`}
                  >
                    {queueRunning ? <Pause size={13} /> : <Play size={13} />}
                    {queueRunning ? 'Pause Queue' : 'Start Queue'}
                  </button>

                  <button
                    onClick={handleCancelQueue}
                    disabled={queuedCount === 0}
                    className="p-2 border border-card-border hover:border-status-lost text-muted-foreground hover:text-status-lost rounded-xl transition-all disabled:opacity-40"
                    title="Cancel Pending Queue"
                  >
                    <XCircle size={14} />
                  </button>
                </div>
              </div>

              {/* Progress Bar & Counter Card */}
              <div className="p-4 border border-card-border rounded-xl bg-muted/20 space-y-3">
                <div className="flex justify-between items-center text-xs font-bold">
                  <span className="text-foreground">Dispatch Progress: {deliveredCount} / {totalInQueue} Sent</span>
                  <span className="text-primary font-mono">{progressPercent}%</span>
                </div>

                {/* Progress Bar Track */}
                <div className="w-full h-3 bg-card border border-card-border rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary transition-all duration-500 rounded-full"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                <div className="grid grid-cols-4 gap-2 text-center pt-1 text-[10px] font-bold">
                  <div className="p-2 bg-background border border-card-border rounded-lg">
                    <span className="text-muted-foreground uppercase block">Queued</span>
                    <span className="text-foreground text-xs">{queuedCount}</span>
                  </div>
                  <div className="p-2 bg-background border border-card-border rounded-lg">
                    <span className="text-status-interested uppercase block">Delivered</span>
                    <span className="text-status-interested text-xs">{deliveredCount}</span>
                  </div>
                  <div className="p-2 bg-background border border-card-border rounded-lg">
                    <span className="text-status-lost uppercase block">Failed</span>
                    <span className="text-status-lost text-xs">{failedCount}</span>
                  </div>
                  <div className="p-2 bg-background border border-card-border rounded-lg">
                    <span className="text-muted-foreground uppercase block">Est. Time</span>
                    <span className="text-foreground text-xs">{Math.ceil((queuedCount * 1.8) / 60)} min</span>
                  </div>
                </div>
              </div>

              {/* Active Queue Datatable */}
              <div className="space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">Active Queue Items</span>
                {!queueStatus?.activeQueueItems || queueStatus.activeQueueItems.length === 0 ? (
                  <div className="py-12 border border-dashed border-card-border rounded-xl text-center text-xs text-muted-foreground">
                    Queue is empty. Enqueue drafts above to begin sending.
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto border border-card-border rounded-xl bg-background divide-y divide-card-border text-xs">
                    {queueStatus.activeQueueItems.map((item) => (
                      <div key={item._id} className="p-3 flex items-center justify-between">
                        <div className="space-y-0.5">
                          <span className="font-bold text-foreground block">{item.subject}</span>
                          <span className="text-[10px] text-muted-foreground">To: {item.recipientEmail}</span>
                        </div>
                        <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${item.status === 'sending' ? 'bg-primary/10 text-primary border-primary/20 animate-pulse' : 'bg-muted text-muted-foreground'}`}>
                          {item.status.toUpperCase()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Bottom Bar */}
            <div className="pt-3 border-t border-card-border flex justify-between items-center text-xs">
              <span className="text-[10px] text-muted-foreground font-semibold">
                Status: <strong className="text-foreground">{queueRunning ? 'Actively Sending...' : 'Idle'}</strong>
              </span>

              <button
                onClick={() => navigate('/email/logs')}
                className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
              >
                View Full Audit Logs
                <ArrowRight size={12} />
              </button>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};

export default SendEmailWorkstation;
