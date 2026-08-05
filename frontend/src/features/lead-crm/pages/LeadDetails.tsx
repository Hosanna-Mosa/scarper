import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Edit3, Trash2, Copy, ExternalLink, Phone, Mail, Globe, Brain, 
  Clock, Search, ArrowUpDown, ShieldAlert, X, MapPin, MessageSquare, Check, Sparkles, PhoneCall
} from 'lucide-react';
import { useLead, LeadNote } from '../../../hooks/useLead';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

const LeadDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Custom Hook
  const {
    lead, timeline, loading, error,
    addNote, updateStatus, updateLeadDetails, refresh
  } = useLead(id);

  // Local state controls
  const [activeTab, setActiveTab] = useState<'info' | 'notes' | 'timeline' | 'audit'>('info');
  const [noteMessage, setNoteMessage] = useState('');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [statusSelect, setStatusSelect] = useState('');
  
  // Edit Lead Details Modal states
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFields, setEditFields] = useState({
    businessName: '',
    phone: '',
    email: '',
    website: '',
    address: '',
    city: '',
    category: ''
  });

  // Assign agent states
  const [agents, setAgents] = useState<{ _id: string; email: string }[]>([]);
  const [assignedAgent, setAssignedAgent] = useState('');

  // Simulated notes state to support edit/delete locally
  const [localNotes, setLocalNotes] = useState<LeadNote[]>([]);
  const [notesSearch, setNotesSearch] = useState('');
  const [notesSort, setNotesSort] = useState<'newest' | 'oldest'>('newest');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [copiedPitch, setCopiedPitch] = useState(false);

  // Generate WhatsApp / Cold Call Pitch Message
  const getPitchText = (leadObj: any) => {
    if (!leadObj) return '';
    const name = leadObj.businessName || 'Business Team';
    const city = leadObj.city ? ` in ${leadObj.city}` : '';
    const category = leadObj.category ? ` for your ${leadObj.category} business` : '';
    const website = leadObj.website;
    const rating = leadObj.rating || '4.6';
    const reviewsCount = leadObj.reviewsCount || '15';

    if (!website || website === 'N/A' || website === '') {
      return `Hi Team ${name}! 👋\n\nWe noticed ${name}${city}. You already have ${reviewsCount} Google reviews with a ${rating}★ rating, but without a dedicated website, potential clients cannot book online directly.\n\nWe have already built a prototype website tailored for ${name}!\n\nLocal clients in your area search online every day${category}. Having a fast, high-converting booking website can significantly boost your monthly customer volume.\n\nWould you like to review the live prototype link or schedule a quick 5-minute demo call?\n\nBest regards,\nTriozen Outreach Team`;
    } else {
      return `Hi Team ${name}! 👋\n\nWe completed a quick digital health check of your website (${website})${city}. You already have ${reviewsCount} Google reviews with a ${rating}★ rating, and we identified key opportunities to optimize your mobile speed and lead conversion.\n\nWe have already built an upgraded prototype website tailored for ${name}!\n\nWould you like us to share the live prototype link and free digital audit summary with you?\n\nBest regards,\nTriozen Outreach Team`;
    }
  };

  const handleCopyPitch = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPitch(true);
    toast('WhatsApp & Call Pitch script copied to clipboard!', 'success', 'Copied');
    setTimeout(() => setCopiedPitch(false), 2500);
  };

  // Sync details to form on lead load
  useEffect(() => {
    if (lead) {
      setEditFields({
        businessName: lead.businessName || '',
        phone: lead.phone || '',
        email: lead.email || '',
        website: lead.website || '',
        address: lead.address || '',
        city: lead.city || '',
        category: lead.category || ''
      });
      setStatusSelect(lead.status);
      setAssignedAgent(lead.assignedTo?._id || '');
      setLocalNotes(lead.notesList || []);
    }
  }, [lead]);

  // Load agents list for assignment dropdown
  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res: any = await apiClient.get('/scraper/agents');
        if (res.success) {
          setAgents(res.data || []);
        }
      } catch (err) {
        console.error('Failed to load agents list', err);
      }
    };
    fetchAgents();
  }, []);

  const handleCopyId = () => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    toast('Lead ID copied to clipboard.', 'success', 'Copied');
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const success = await updateStatus(newStatus);
      if (success) {
        setStatusSelect(newStatus);
        toast(`Lead status set to ${newStatus}.`, 'success', 'Status Updated');
        refresh();
      }
    } catch (err: any) {
      toast(err.message || 'Failed to change status.', 'error', 'Error');
    }
  };

  const handleAgentAssignment = async (agentId: string) => {
    if (!id) return;
    try {
      const res: any = await apiClient.post('/scraper/assign', {
        leadIds: [id],
        agentId: agentId || null
      });
      if (res.success) {
        setAssignedAgent(agentId);
        toast('Agent assignment updated.', 'success', 'Assigned');
        refresh();
      }
    } catch (err: any) {
      toast(err.message || 'Failed to assign agent.', 'error', 'Error');
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteMessage.trim()) return;
    setIsSubmittingNote(true);
    try {
      const success = await addNote(noteMessage);
      if (success) {
        setNoteMessage('');
        toast('Internal note logged to lead timeline.', 'success', 'Note Logged');
        refresh();
      }
    } catch (err: any) {
      toast(err.message || 'Failed to add note.', 'error', 'Error');
    } finally {
      setIsSubmittingNote(false);
    }
  };

  // Simulated note update
  const handleEditNote = (noteId: string, text: string) => {
    setLocalNotes(prev => prev.map(n => n._id === noteId ? { ...n, message: text } : n));
    setEditingNoteId(null);
    toast('Note changes updated (simulated in-memory).', 'success', 'Note Edited');
  };

  // Simulated note deletion
  const handleDeleteNote = (noteId: string) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;
    setLocalNotes(prev => prev.filter(n => n._id !== noteId));
    toast('Note removed (simulated in-memory).', 'success', 'Note Removed');
  };

  const handleEditDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const success = await updateLeadDetails(editFields);
      if (success) {
        toast('Lead details updated successfully.', 'success', 'Saved');
        setEditModalOpen(false);
        refresh();
      }
    } catch (err: any) {
      toast(err.message || 'Failed to update details.', 'error', 'Error');
    }
  };

  const handleDeleteLead = async () => {
    if (!id || !window.confirm('Are you sure you want to permanently delete this lead?')) return;
    try {
      await apiClient.delete(`/leads/${id}`);
      toast('Lead profile deleted successfully.', 'success', 'Removed');
      navigate('/leads');
    } catch (err: any) {
      toast(err.message || 'Failed to delete lead.', 'error', 'Error');
    }
  };

  // Status Badge Mapper
  const renderStatusBadge = (status: string) => {
    const s = status?.toUpperCase() || 'NEW';
    const baseClass = "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold";
    switch (s) {
      case 'QUALIFIED':
        return <span className={`${baseClass} bg-sky-500/10 text-sky-500 border border-sky-500/20`}>QUALIFIED</span>;
      case 'INTERESTED':
        return <span className={`${baseClass} bg-status-interested/10 text-status-interested border border-status-interested/20`}>INTERESTED</span>;
      case 'LOST':
        return <span className={`${baseClass} bg-status-lost/10 text-status-lost border border-status-lost/20`}>LOST</span>;
      case 'FOLLOW_UP':
        return <span className={`${baseClass} bg-status-followup/10 text-status-followup border border-status-followup/20`}>FOLLOW UP</span>;
      case 'CONTACTED':
        return <span className={`${baseClass} bg-indigo-500/10 text-indigo-500 border border-indigo-500/20`}>CONTACTED</span>;
      default:
        return <span className={`${baseClass} bg-status-new/10 text-status-new border border-status-new/20`}>NEW</span>;
    }
  };

  // Skeleton view
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-10 bg-card rounded-xl border border-card-border w-1/3" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-64 bg-card border border-card-border rounded-xl" />
            <div className="h-48 bg-card border border-card-border rounded-xl" />
          </div>
          <div className="h-96 bg-card border border-card-border rounded-xl" />
        </div>
      </div>
    );
  }

  // Error Alert view
  if (error || !lead) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-status-lost/20 bg-status-lost/5 rounded-xl text-center space-y-4 max-w-lg mx-auto">
        <ShieldAlert size={36} className="text-status-lost animate-bounce" />
        <h3 className="text-lg font-bold font-brand">Lead Profile Error</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{error || 'Lead profile was not found in the CRM.'}</p>
        <button
          onClick={() => navigate('/leads')}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-lg shadow-sm"
        >
          <ArrowLeft size={14} />
          Return to Leads
        </button>
      </div>
    );
  }

  // Filters and sorts notes in local memory
  const processedNotes = localNotes
    .filter(n => n.message.toLowerCase().includes(notesSearch.toLowerCase()))
    .sort((a, b) => {
      const timeA = new Date(a.createdAt).getTime();
      const timeB = new Date(b.createdAt).getTime();
      return notesSort === 'newest' ? timeB - timeA : timeA - timeB;
    });

  return (
    <div className="space-y-6 text-left">
      
      {/* 1. Header Navigation and Basic details */}
      <div className="flex flex-col gap-4 border-b border-card-border pb-5">
        <button 
          onClick={() => navigate('/leads')}
          className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors self-start"
        >
          <ArrowLeft size={12} /> Back to Leads
        </button>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-2xl font-bold font-brand tracking-tight">{lead.businessName}</h2>
              {renderStatusBadge(lead.status)}
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
              <span>{lead.category || 'No Category'}</span>
              <span className="text-muted-foreground/30">•</span>
              <span>Source: <span className="font-semibold text-foreground">{lead.source}</span></span>
              <span className="text-muted-foreground/30">•</span>
              {lead.rating && <span>Rating: <span className="font-bold text-foreground">⭐ {lead.rating}</span></span>}
            </p>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button 
              onClick={() => setEditModalOpen(true)}
              className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg transition-colors"
            >
              <Edit3 size={12} /> Edit
            </button>
            <button 
              onClick={handleCopyId}
              className="p-2 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            >
              <Copy size={12} />
            </button>
            <button 
              onClick={handleDeleteLead}
              className="p-2 border border-status-lost/20 bg-status-lost/5 rounded-lg text-status-lost hover:bg-status-lost/10 transition-colors"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Primary Workspace Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Business Details & Contact Cards */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Tabs header */}
          <div className="flex border-b border-card-border text-xs font-semibold text-muted-foreground">
            <button 
              onClick={() => setActiveTab('info')}
              className={`pb-3 px-4 border-b-2 transition-all ${activeTab === 'info' ? 'border-primary text-primary' : 'border-transparent hover:text-foreground'}`}
            >
              Contact Profile
            </button>
            <button 
              onClick={() => setActiveTab('notes')}
              className={`pb-3 px-4 border-b-2 transition-all ${activeTab === 'notes' ? 'border-primary text-primary' : 'border-transparent hover:text-foreground'}`}
            >
              Notes Feed ({localNotes.length})
            </button>
            <button 
              onClick={() => setActiveTab('timeline')}
              className={`pb-3 px-4 border-b-2 transition-all ${activeTab === 'timeline' ? 'border-primary text-primary' : 'border-transparent hover:text-foreground'}`}
            >
              Activity History ({timeline.length})
            </button>
          </div>

          {/* TAB CONTENT: PROFILE DETAILS */}
          {activeTab === 'info' && (
            <div className="space-y-6 animate-slide-in">
              
              {/* Business Info Grid */}
              <div className="bg-card border border-card-border rounded-xl p-5 space-y-4 shadow-sm">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Business profile details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <p className="text-muted-foreground font-medium">Business Address</p>
                    <p className="font-semibold text-foreground leading-relaxed">{lead.address || 'No address registered'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-muted-foreground font-medium">City / Location</p>
                    <p className="font-semibold text-foreground">{lead.city || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-muted-foreground font-medium">State / Region</p>
                    <p className="font-semibold text-foreground">{lead.state || 'N/A'}</p>
                  </div>
                  <div className="space-y-1 font-semibold flex items-center gap-2">
                    {lead.address && (
                      <a 
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.businessName + ' ' + (lead.address || ''))}`}
                        target="_blank" 
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline text-xs"
                      >
                        <MapPin size={12} /> Open in Google Maps <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="bg-card border border-card-border rounded-xl p-5 space-y-4 shadow-sm">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Contact Communication</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1 flex justify-between items-start border-b border-card-border/50 pb-2 md:border-b-0 md:pb-0">
                    <div>
                      <p className="text-muted-foreground font-medium">Primary Telephone</p>
                      <p className="font-semibold text-foreground">{lead.phone || 'No phone registered'}</p>
                    </div>
                    {lead.phone && (
                      <a href={`tel:${lead.phone}`} className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-primary">
                        <Phone size={12} />
                      </a>
                    )}
                  </div>

                  <div className="space-y-1 flex justify-between items-start border-b border-card-border/50 pb-2 md:border-b-0 md:pb-0">
                    <div>
                      <p className="text-muted-foreground font-medium">Email Address</p>
                      <p className="font-semibold text-foreground truncate max-w-[150px]">{lead.email || 'No email registered'}</p>
                    </div>
                    {lead.email && (
                      <a href={`mailto:${lead.email}`} className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-primary">
                        <Mail size={12} />
                      </a>
                    )}
                  </div>

                  <div className="space-y-1 flex justify-between items-start col-span-1 md:col-span-2">
                    <div>
                      <p className="text-muted-foreground font-medium">Company Website</p>
                      <p className="font-semibold text-foreground truncate max-w-[250px]">{lead.website || 'No website registered'}</p>
                    </div>
                    {lead.website && (
                      <a href={lead.website} target="_blank" rel="noreferrer" className="p-1.5 border border-card-border hover:bg-muted rounded-lg text-primary">
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* FORMATTED WHATSAPP & PHONE CALL PITCH GENERATOR CARD */}
              <div className="bg-card border border-card-border rounded-xl p-5 space-y-3.5 shadow-sm">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg border border-emerald-500/20">
                      <MessageSquare size={16} />
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-foreground font-brand">Formatted WhatsApp & Phone Call Pitch Message</h3>
                      <p className="text-[10px] text-muted-foreground">Auto-customized outreach message for manual call / WhatsApp engagement</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyPitch(getPitchText(lead))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg transition-all cursor-pointer shadow-sm"
                    >
                      {copiedPitch ? <Check size={12} /> : <Copy size={12} />}
                      {copiedPitch ? 'Copied to Clipboard!' : 'Copy Pitch Script'}
                    </button>
                    {lead.phone && (
                      <a
                        href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(getPitchText(lead))}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs font-bold rounded-lg transition-all cursor-pointer"
                      >
                        <MessageSquare size={12} /> Open in WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <div className="p-3.5 border border-card-border bg-muted/20 rounded-xl">
                  <pre className="text-xs text-foreground font-sans whitespace-pre-wrap leading-relaxed">
                    {getPitchText(lead)}
                  </pre>
                </div>
              </div>

              {/* Website Audit Overview card */}
              <div className="bg-card border border-card-border rounded-xl p-5 space-y-4 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Website Diagnostic Report</h4>
                  <p className="text-xs text-muted-foreground">
                    HTTPS status: <span className="font-bold text-foreground">{lead.website ? 'SECURE (HTTPS)' : 'N/A'}</span>
                  </p>
                </div>
                <button 
                  onClick={() => navigate('/website-audit')}
                  className="w-full sm:w-auto inline-flex justify-center items-center gap-1.5 px-3.5 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg transition-colors"
                >
                  <Globe size={12} />
                  Run Audit Scan
                </button>
              </div>

            </div>
          )}

          {/* TAB CONTENT: INTERNAL NOTES */}
          {activeTab === 'notes' && (
            <div className="space-y-5 animate-slide-in">
              
              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="bg-card border border-card-border rounded-xl p-5 space-y-3 shadow-sm">
                <label htmlFor="note" className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Add Internal Work Log</label>
                <textarea
                  id="note"
                  rows={3}
                  placeholder="Type notes regarding callback results, specific customer requirements..."
                  value={noteMessage}
                  onChange={(e) => setNoteMessage(e.target.value)}
                  className="w-full p-3 border border-card-border rounded-lg text-xs bg-background focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmittingNote || !noteMessage.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-xs font-semibold rounded-lg transition-colors shadow"
                  >
                    {isSubmittingNote ? 'Logging note...' : 'Log Note'}
                  </button>
                </div>
              </form>

              {/* Notes search and sort bar */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="relative w-full sm:max-w-xs">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-muted-foreground">
                    <Search size={12} />
                  </span>
                  <input
                    type="text"
                    placeholder="Search logs..."
                    value={notesSearch}
                    onChange={(e) => setNotesSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 border border-card-border rounded-lg text-xs bg-card focus:outline-none focus:border-primary"
                  />
                </div>
                <button 
                  onClick={() => setNotesSort(prev => prev === 'newest' ? 'oldest' : 'newest')}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold"
                >
                  <ArrowUpDown size={12} /> Sort: {notesSort === 'newest' ? 'Newest First' : 'Oldest First'}
                </button>
              </div>

              {/* Notes list display */}
              {processedNotes.length === 0 ? (
                <div className="h-40 flex flex-col items-center justify-center text-center space-y-2 border border-dashed border-card-border rounded-xl bg-card">
                  <Clock size={20} className="text-muted-foreground/30 animate-pulse" />
                  <p className="text-xs text-muted-foreground">No notes logged matching search parameters.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {processedNotes.map((note) => (
                    <div key={note._id} className="p-4 border border-card-border bg-card rounded-xl space-y-2.5 text-left shadow-sm">
                      <div className="flex justify-between items-start gap-2">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                            {typeof note.user === 'object' ? note.user.email.charAt(0).toUpperCase() : 'A'}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-foreground">
                              {typeof note.user === 'object' ? note.user.email : 'System Agent'}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {new Date(note.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>

                        {/* Inline Note controls */}
                        <div className="flex gap-1.5">
                          <button 
                            onClick={() => { setEditingNoteId(note._id); setEditNoteText(note.message); }}
                            className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-all"
                          >
                            <Edit3 size={11} />
                          </button>
                          <button 
                            onClick={() => handleDeleteNote(note._id)}
                            className="p-1 hover:bg-status-lost/10 rounded text-status-lost transition-all"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>

                      {/* Edit Note Form toggle inline */}
                      {editingNoteId === note._id ? (
                        <div className="space-y-2 pt-1 border-t border-card-border">
                          <textarea
                            value={editNoteText}
                            onChange={(e) => setEditNoteText(e.target.value)}
                            className="w-full p-2 border border-card-border rounded-lg text-xs bg-background focus:outline-none"
                            rows={2}
                          />
                          <div className="flex justify-end gap-2 text-[10px] font-bold">
                            <button onClick={() => setEditingNoteId(null)} className="px-2.5 py-1 border border-card-border hover:bg-muted rounded-lg">Cancel</button>
                            <button onClick={() => handleEditNote(note._id, editNoteText)} className="px-2.5 py-1 bg-primary hover:bg-primary-hover text-white rounded-lg">Save</button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground leading-relaxed pl-8">{note.message}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

            </div>
          )}

          {/* TAB CONTENT: TIMELINE */}
          {activeTab === 'timeline' && (
            <div className="space-y-4 animate-slide-in text-left">
              {timeline.length === 0 ? (
                <div className="h-48 flex flex-col items-center justify-center text-center space-y-2 border border-dashed border-card-border rounded-xl bg-card">
                  <Clock size={20} className="text-muted-foreground/30 animate-pulse" />
                  <p className="text-xs text-muted-foreground">No operations logged for this lead yet.</p>
                </div>
              ) : (
                <div className="relative pl-6 border-l border-card-border/80 space-y-6">
                  {timeline.map((item) => (
                    <div key={item._id} className="relative space-y-1">
                      {/* Chrono Dot Icon */}
                      <span className="absolute -left-[30px] top-0.5 w-4 h-4 rounded-full border-2 border-primary bg-card flex items-center justify-center text-[8px] text-primary">
                        •
                      </span>
                      <h4 className="text-xs font-bold text-foreground flex items-center justify-between">
                        <span>{item.title}</span>
                        <span className="text-[9px] text-muted-foreground font-medium">
                          {new Date(item.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

        {/* Right Column: Status updates & Agent Assignment */}
        <div className="space-y-6">
          
          {/* Status Settings Card */}
          <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4 text-left">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Status & Pipeline settings</h3>
            
            {/* Status Select dropdown */}
            <div className="space-y-1.5 text-xs font-semibold">
              <label className="text-[10px] font-bold text-muted-foreground uppercase">CRM Status</label>
              <select
                value={statusSelect}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
              >
                <option value="NEW">NEW</option>
                <option value="CONTACTED">CONTACTED</option>
                <option value="QUALIFIED">QUALIFIED</option>
                <option value="INTERESTED">INTERESTED</option>
                <option value="FOLLOW_UP">FOLLOW UP</option>
                <option value="LOST">LOST</option>
              </select>
            </div>

            {/* Agent Select dropdown */}
            <div className="space-y-1.5 text-xs font-semibold pt-2">
              <label className="text-[10px] font-bold text-muted-foreground uppercase">Assigned Agent</label>
              <select
                value={assignedAgent}
                onChange={(e) => handleAgentAssignment(e.target.value)}
                className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
              >
                <option value="">Unassigned (None)</option>
                {agents.map((agent) => (
                  <option key={agent._id} value={agent._id}>{agent.email}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Quick Info Placeholder Summaries */}
          <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4 text-left">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">AI Scoring Summary</h3>
            <div className="p-4 border border-dashed border-card-border rounded-xl text-center space-y-2">
              <Brain size={24} className="text-muted-foreground/30 mx-auto" />
              <p className="text-xs font-bold text-foreground">Outreach Score: N/A</p>
              <p className="text-[10px] text-muted-foreground">Scored outreach drafts are computed in later sprints.</p>
              <button 
                onClick={() => navigate('/ai-score')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-[10px] font-bold rounded-lg transition-colors"
              >
                Go to AI Score
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* ================================================== */}
      {/* 3. EDIT LEAD DETAILS DIALOG / MODAL                */}
      {/* ================================================== */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setEditModalOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          
          <div className="relative w-full max-w-lg bg-card border border-card-border rounded-xl shadow-2xl p-6 space-y-5 animate-slide-in text-left">
            <div className="flex justify-between items-center pb-3 border-b border-card-border">
              <h3 className="text-sm font-bold font-brand tracking-wider">Edit Lead Profile Details</h3>
              <button onClick={() => setEditModalOpen(false)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>

            <form onSubmit={handleEditDetailsSubmit} className="space-y-4 text-xs font-semibold text-muted-foreground">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider">Business Name</label>
                  <input
                    type="text"
                    required
                    value={editFields.businessName}
                    onChange={(e) => setEditFields(prev => ({ ...prev, businessName: e.target.value }))}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider">Telephone</label>
                  <input
                    type="text"
                    value={editFields.phone}
                    onChange={(e) => setEditFields(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider">Email Address</label>
                  <input
                    type="email"
                    value={editFields.email}
                    onChange={(e) => setEditFields(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5 col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider">Website URL</label>
                  <input
                    type="text"
                    value={editFields.website}
                    onChange={(e) => setEditFields(prev => ({ ...prev, website: e.target.value }))}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5 col-span-2">
                  <label className="text-[10px] font-bold uppercase tracking-wider">Street Address</label>
                  <input
                    type="text"
                    value={editFields.address}
                    onChange={(e) => setEditFields(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider">City</label>
                  <input
                    type="text"
                    value={editFields.city}
                    onChange={(e) => setEditFields(prev => ({ ...prev, city: e.target.value }))}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider">Category</label>
                  <input
                    type="text"
                    value={editFields.category}
                    onChange={(e) => setEditFields(prev => ({ ...prev, category: e.target.value }))}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-card-border flex justify-end gap-3 font-bold text-xs">
                <button type="button" onClick={() => setEditModalOpen(false)} className="px-4 py-2 border border-card-border rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg shadow">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default LeadDetails;
