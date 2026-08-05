import React, { useEffect, useState } from 'react';
import { 
  Inbox, Send, FileText, Clock, AlertOctagon, Trash2, Archive, 
  Search, RefreshCw, Sparkles, CornerUpLeft, Paperclip, 
  MessageSquare, X
} from 'lucide-react';
import { useInboxIntelligence, EmailThread, EmailMessage, InboxAnalytics } from '../../../hooks/useInboxIntelligence';
import { useToast } from '../../../components/Toast';

const FOLDERS: { id: string; label: string; icon: any }[] = [
  { id: 'Inbox', label: 'Inbox', icon: Inbox },
  { id: 'Sent', label: 'Sent', icon: Send },
  { id: 'Drafts', label: 'Drafts', icon: FileText },
  { id: 'Scheduled', label: 'Scheduled', icon: Clock },
  { id: 'Spam', label: 'Spam', icon: AlertOctagon },
  { id: 'Trash', label: 'Trash', icon: Trash2 },
  { id: 'Archived', label: 'Archived', icon: Archive }
];

const UnifiedInboxPage: React.FC = () => {
  const { toast } = useToast();
  const {
    getAnalytics, getThreads, getThreadById, sendMessage, replyToThread, syncInbox, classifyMessage, loading
  } = useInboxIntelligence();

  // State
  const [activeFolder, setActiveFolder] = useState<string>('Inbox');
  const [analytics, setAnalytics] = useState<InboxAnalytics | null>(null);
  const [threads, setThreads] = useState<EmailThread[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('ALL');

  // Selected Thread View
  const [selectedThread, setSelectedThread] = useState<EmailThread | null>(null);
  const [messages, setMessages] = useState<EmailMessage[]>([]);
  const [replyBody, setReplyBody] = useState('');

  // New Outbound Email Modal
  const [isComposeOpen, setIsComposeOpen] = useState(false);
  const [composeRecipient, setComposeRecipient] = useState('');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');

  const loadData = async () => {
    try {
      const [anData, thData] = await Promise.all([
        getAnalytics(),
        getThreads({ folder: activeFolder, search: searchQuery, classification: classificationFilter })
      ]);
      setAnalytics(anData);
      setThreads(thData);
    } catch (err: any) {
      toast(err.message || 'Failed to load inbox data', 'error', 'Error');
    }
  };

  useEffect(() => {
    loadData();
  }, [activeFolder, classificationFilter]);

  const handleSelectThread = async (thread: EmailThread) => {
    try {
      const res = await getThreadById(thread._id);
      if (res) {
        setSelectedThread(res.thread);
        setMessages(res.messages);
      }
    } catch (err: any) {
      toast(err.message || 'Failed to load conversation messages', 'error', 'Error');
    }
  };

  const handleSendReply = async () => {
    if (!selectedThread || !replyBody.trim()) return;
    try {
      await replyToThread(selectedThread._id, replyBody);
      toast('Reply sent successfully.', 'success', 'Reply Sent');
      setReplyBody('');
      handleSelectThread(selectedThread);
      loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to send reply', 'error', 'Error');
    }
  };

  const handleApplySuggestedReply = (body: string) => {
    setReplyBody(body);
    toast('AI suggested reply applied to composer.', 'info', 'AI Suggestion Applied');
  };

  const handleSendNewMessage = async () => {
    if (!composeRecipient || !composeSubject || !composeBody) {
      toast('Recipient, subject, and body are required.', 'error', 'Validation Error');
      return;
    }
    try {
      await sendMessage({
        recipientEmail: composeRecipient,
        subject: composeSubject,
        bodyText: composeBody
      });
      toast('New email sent successfully.', 'success', 'Email Sent');
      setIsComposeOpen(false);
      setComposeRecipient('');
      setComposeSubject('');
      setComposeBody('');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to send email', 'error', 'Error');
    }
  };

  const handleSimulateInboundReply = async () => {
    try {
      await classifyMessage({
        senderEmail: 'lead.interested@spa-bhimavaram.com',
        subject: 'Re: Strategic Opportunity for Spa Business',
        bodyText: 'Hi team, I reviewed your proposal and would love to schedule a Zoom demo call next Tuesday at 10 AM. Please send over the meeting invite.'
      });
      toast('Simulated inbound reply received and AI classified as Meeting Requested!', 'success', 'Inbound Reply Received');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Simulation failed', 'error', 'Error');
    }
  };

  const handleSync = async () => {
    try {
      await syncInbox();
      toast('Inbox synchronization complete.', 'success', 'Synced');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Sync failed', 'error', 'Error');
    }
  };

  const latestInboundMessage = messages.slice().reverse().find(m => m.direction === 'INBOUND');

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Inbox className="w-5 h-5 text-primary animate-pulse" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Unified Inbox & AI Reply Intelligence</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Receive, organize, AI-classify, search, and automate customer responses directly inside LeadHarvest CRM.
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => setIsComposeOpen(true)}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-primary/20 cursor-pointer"
          >
            <Send size={15} />
            Compose Email
          </button>

          <button
            onClick={handleSimulateInboundReply}
            className="px-3 py-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
            title="Simulate Inbound Reply"
          >
            <Sparkles size={14} />
            Simulate Reply
          </button>

          <button
            onClick={handleSync}
            className="p-2 bg-card border border-card-border hover:bg-muted rounded-xl transition-all"
            title="Sync Inbox"
          >
            <RefreshCw size={15} className={`text-muted-foreground ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Top Analytics Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Total Replies</span>
          <p className="text-lg font-bold font-brand text-foreground">{analytics?.totalReplies || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Unread</span>
          <p className="text-lg font-bold font-brand text-primary">{analytics?.unreadCount || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Interested</span>
          <p className="text-lg font-bold font-brand text-status-interested">{analytics?.interested || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Meetings Requested</span>
          <p className="text-lg font-bold font-brand text-amber-500">{analytics?.meetingsRequested || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Spam</span>
          <p className="text-lg font-bold font-brand text-purple-500">{analytics?.spam || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Reply Rate</span>
          <p className="text-lg font-bold font-brand text-blue-500">{analytics?.replyRate || 0}%</p>
        </div>
      </div>

      {/* Main 3-Column Inbox Interface */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[600px]">
        
        {/* Col 1 (2 Cols): Folder Navigation Sidebar */}
        <div className="lg:col-span-2 bg-card border border-card-border p-3 rounded-2xl shadow-sm space-y-1.5 text-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 py-1 block">Folders</span>
          {FOLDERS.map((folder) => {
            const Icon = folder.icon;
            const isActive = activeFolder === folder.id;
            return (
              <button
                key={folder.id}
                onClick={() => {
                  setActiveFolder(folder.id);
                  setSelectedThread(null);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition-all font-semibold ${
                  isActive ? 'bg-primary text-white shadow-sm font-bold' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon size={14} />
                  <span>{folder.label}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Col 2 (4 Cols): Threaded Conversation List */}
        <div className="lg:col-span-4 bg-card border border-card-border p-4 rounded-2xl shadow-sm space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                className="w-full pl-9 pr-3 py-1.5 bg-background border border-card-border rounded-xl text-xs focus:outline-none"
              />
            </div>

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
              {threads.map((t) => {
                const isSelected = selectedThread?._id === t._id;
                return (
                  <div
                    key={t._id}
                    onClick={() => handleSelectThread(t)}
                    className={`p-3 border rounded-xl cursor-pointer transition-all space-y-1.5 ${
                      isSelected ? 'border-primary bg-primary/5 shadow-sm' : 'border-card-border bg-background/50 hover:bg-muted/20'
                    }`}
                  >
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="font-bold text-foreground line-clamp-1">{t.leadId?.businessName || t.subject}</span>
                      <span className="text-[10px] text-muted-foreground font-mono">{new Date(t.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>

                    <p className="text-xs font-semibold text-foreground line-clamp-1">{t.subject}</p>
                    <p className="text-[11px] text-muted-foreground line-clamp-1">{t.snippet}</p>

                    <div className="flex items-center gap-1.5 pt-1">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${
                        t.aiClassification === 'Interested' || t.aiClassification === 'Meeting Requested'
                          ? 'bg-status-interested/10 text-status-interested border-status-interested/20'
                          : 'bg-primary/10 text-primary border-primary/20'
                      }`}>
                        {t.aiClassification}
                      </span>

                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${
                        t.sentiment === 'Positive' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' :
                        t.sentiment === 'Negative' ? 'bg-status-lost/10 text-status-lost border-status-lost/20' :
                        'bg-muted text-muted-foreground border-card-border'
                      }`}>
                        {t.sentiment}
                      </span>
                    </div>
                  </div>
                );
              })}

              {threads.length === 0 && (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  No conversation threads found in {activeFolder}.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Col 3 (6 Cols): Message History, AI Intelligence Banner & Reply Composer */}
        <div className="lg:col-span-6 bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 flex flex-col justify-between">
          {selectedThread ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between text-xs">
              
              {/* Thread Header & AI Summary */}
              <div className="space-y-3 border-b border-card-border pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-foreground text-sm font-brand">{selectedThread.subject}</h3>
                    <p className="text-[11px] text-muted-foreground">Lead: {selectedThread.leadId?.businessName || 'Outreach Lead'}</p>
                  </div>
                  <span className="px-2.5 py-1 text-[10px] font-bold bg-primary/10 text-primary rounded-full border border-primary/20">
                    {selectedThread.aiClassification}
                  </span>
                </div>

                {selectedThread.aiSummary && (
                  <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl space-y-1">
                    <span className="text-[10px] font-bold uppercase text-primary tracking-wider flex items-center gap-1">
                      <Sparkles size={12} /> AI Conversation Summary
                    </span>
                    <p className="text-xs text-foreground font-medium">{selectedThread.aiSummary}</p>
                  </div>
                )}
              </div>

              {/* Messages Timeline */}
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 flex-1">
                {messages.map((m) => {
                  const isInbound = m.direction === 'INBOUND';
                  return (
                    <div
                      key={m._id}
                      className={`p-3.5 rounded-2xl border space-y-1.5 max-w-[85%] ${
                        isInbound
                          ? 'bg-muted/30 border-card-border text-left mr-auto'
                          : 'bg-primary/10 border-primary/20 text-left ml-auto'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] font-bold">
                        <span className="text-foreground font-brand">{m.senderName || m.senderEmail}</span>
                        <span className="text-muted-foreground font-mono">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      <p className="text-xs text-foreground font-mono leading-relaxed whitespace-pre-wrap">{m.bodyText}</p>
                    </div>
                  );
                })}
              </div>

              {/* AI One-Click Suggested Responses */}
              {latestInboundMessage?.suggestedReplies && latestInboundMessage.suggestedReplies.length > 0 && (
                <div className="space-y-2 border-t border-card-border pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary flex items-center gap-1">
                    <Sparkles size={12} /> One-Click AI Suggested Responses
                  </span>
                  <div className="grid grid-cols-1 gap-1.5">
                    {latestInboundMessage.suggestedReplies.map((sugg, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleApplySuggestedReply(sugg.body)}
                        className="p-2 border border-primary/30 bg-primary/5 hover:bg-primary/10 rounded-xl text-left font-semibold text-[11px] text-foreground flex justify-between items-center transition-all cursor-pointer group"
                      >
                        <span className="line-clamp-1">{sugg.label}</span>
                        <CornerUpLeft size={13} className="text-primary group-hover:scale-110 transition-transform" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Reply Composer */}
              <div className="space-y-2 border-t border-card-border pt-3">
                <textarea
                  rows={3}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="Type your reply or choose an AI suggestion above..."
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl text-xs font-mono focus:outline-none"
                />

                <div className="flex justify-between items-center">
                  <button type="button" className="p-2 text-muted-foreground hover:text-foreground">
                    <Paperclip size={15} />
                  </button>

                  <button
                    onClick={handleSendReply}
                    className="px-4 py-2 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-md shadow-primary/20 cursor-pointer"
                  >
                    <Send size={13} /> Send Reply
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 text-muted-foreground space-y-3">
              <MessageSquare size={36} className="text-muted-foreground/40" />
              <p className="text-sm font-bold font-brand text-foreground">Select a conversation thread to view message history and AI reply assistant</p>
            </div>
          )}
        </div>

      </div>

      {/* COMPOSE MODAL */}
      {isComposeOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-lg w-full shadow-2xl space-y-4 text-left text-xs animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                <Send size={16} className="text-primary" />
                Compose Outbound Email
              </h3>
              <button onClick={() => setIsComposeOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Recipient Email</label>
                <input
                  type="email"
                  value={composeRecipient}
                  onChange={(e) => setComposeRecipient(e.target.value)}
                  placeholder="prospect@business.com"
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl font-semibold text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Subject</label>
                <input
                  type="text"
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  placeholder="Strategic Opportunity..."
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl font-semibold text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Email Body</label>
                <textarea
                  rows={5}
                  value={composeBody}
                  onChange={(e) => setComposeBody(e.target.value)}
                  placeholder="Write your email copy..."
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl font-mono text-foreground focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-card-border pt-3">
              <button
                onClick={() => setIsComposeOpen(false)}
                className="px-4 py-2 border border-card-border text-foreground font-bold rounded-xl"
              >
                Cancel
              </button>

              <button
                onClick={handleSendNewMessage}
                className="px-4 py-2 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl"
              >
                Send Email
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default UnifiedInboxPage;
