import React, { useEffect, useState } from 'react';
import { 
  Send, Plus, Search, RefreshCw, 
  Clock, Sparkles, 
  Trash2, Eye, X, Layers, Play, Pause, Sliders
} from 'lucide-react';
import { useCampaignAutomation, EmailCampaign, CampaignQueueItem, CampaignAnalytics, CampaignStep } from '../../../hooks/useCampaignAutomation';
import { useToast } from '../../../components/Toast';

const CampaignAutomationDashboardPage: React.FC = () => {
  const { toast } = useToast();
  const {
    getAnalytics, getCampaigns, createCampaign, updateCampaign, deleteCampaign,
    enrollLeads, pauseCampaign, resumeCampaign, cancelCampaign, getQueue, getTimeline, loading
  } = useCampaignAutomation();

  const [activeTab, setActiveTab] = useState<'campaigns' | 'builder' | 'queue' | 'timeline'>('campaigns');

  // Analytics State
  const [analytics, setAnalytics] = useState<CampaignAnalytics | null>(null);

  // Campaigns State
  const [campaigns, setCampaigns] = useState<EmailCampaign[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedCampaign, setSelectedCampaign] = useState<EmailCampaign | null>(null);
  const [timelineEvents, setTimelineEvents] = useState<any[]>([]);

  // Queue Monitor State
  const [queueItems, setQueueItems] = useState<CampaignQueueItem[]>([]);
  const [queueStatusFilter, setQueueStatusFilter] = useState('ALL');

  // Sequence Builder Form State
  const [editingCampaignId, setEditingCampaignId] = useState<string | null>(null);
  const [campaignName, setCampaignName] = useState('Automated Cold Outreach Campaign');
  const [campaignDesc, setCampaignDesc] = useState('Multi-step automated email outreach sequence with business hours and retries.');
  const [scheduleMode, setScheduleMode] = useState<'IMMEDIATE' | 'SCHEDULED' | 'BUSINESS_HOURS'>('IMMEDIATE');
  
  // Business Hours
  const [businessHoursEnabled, setBusinessHoursEnabled] = useState(true);
  const [startHour, setStartHour] = useState('09:00');
  const [endHour, setEndHour] = useState('18:00');

  // Rate Limiting
  const [emailsPerMin, setEmailsPerMin] = useState(5);

  // Retry Policy
  const [maxRetries, setMaxRetries] = useState(3);

  // Stop Conditions
  const [stopOnReply, setStopOnReply] = useState(true);
  const [stopOnBounce, setStopOnBounce] = useState(true);
  const [stopOnWon, setStopOnWon] = useState(true);

  // Steps
  const [steps, setSteps] = useState<CampaignStep[]>([
    {
      stepNumber: 1,
      subject: 'Strategic Growth Opportunity for {{businessName}}',
      body: 'Hi {{businessName}} team,\n\nI was reviewing your business profile in {{city}} and noticed an opportunity to expand your local reach.\n\nWould you be open to a 5-minute review?\n\nBest regards,\nOutreach Team',
      delayMinutes: 0
    },
    {
      stepNumber: 2,
      subject: 'Re: Strategic Growth Opportunity for {{businessName}}',
      body: 'Hi {{businessName}} team,\n\nFollowing up on my previous note. We recently helped a similar company in {{city}} double their online leads.\n\nLet me know if you would like me to send over details.\n\nBest regards,\nOutreach Team',
      delayMinutes: 2880 // 2 days
    },
    {
      stepNumber: 3,
      subject: 'Final Check-in: {{businessName}} Outreach',
      body: 'Hi team,\n\nOne last quick check-in. If you are not interested right now, no worries at all!\n\nHave a great week.\n\nBest regards,\nOutreach Team',
      delayMinutes: 7200 // 5 days
    }
  ]);

  const loadData = async () => {
    try {
      const [anData, cmpData, qData] = await Promise.all([
        getAnalytics(),
        getCampaigns(),
        getQueue()
      ]);
      setAnalytics(anData);
      setCampaigns(cmpData);
      setQueueItems(qData);
    } catch (err: any) {
      toast(err.message || 'Failed to load campaign data', 'error', 'Error');
    }
  };

  useEffect(() => {
    loadData();
  }, [getAnalytics, getCampaigns, getQueue]);

  // Handlers
  const handleSaveCampaign = async () => {
    if (!campaignName.trim()) {
      toast('Campaign name is required.', 'error', 'Validation Error');
      return;
    }
    if (steps.length === 0) {
      toast('Campaign sequence must have at least one step.', 'error', 'Validation Error');
      return;
    }

    try {
      const payload: Partial<EmailCampaign> = {
        name: campaignName,
        description: campaignDesc,
        schedule: { mode: scheduleMode, timezone: 'UTC' },
        businessHours: {
          enabled: businessHoursEnabled,
          days: [1, 2, 3, 4, 5],
          startHour,
          endHour,
          timezone: 'UTC'
        },
        rateLimit: { emailsPerSec: 1, emailsPerMin, emailsPerHour: emailsPerMin * 60 },
        retryPolicy: { maxRetries, retryDelayMinutes: 10, retryOn: ['SMTP_TIMEOUT', 'TEMPORARY_FAILURE'] },
        stopConditions: {
          stopOnReply,
          stopOnBounce,
          stopOnManualCancel: true,
          stopOnWon,
          stopOnLost: true,
          stopOnUnsubscribe: true
        },
        steps
      };

      if (editingCampaignId) {
        await updateCampaign(editingCampaignId, payload);
        toast('Campaign updated successfully.', 'success', 'Campaign Updated');
      } else {
        await createCampaign(payload);
        toast('Campaign created successfully.', 'success', 'Campaign Created');
      }

      setEditingCampaignId(null);
      loadData();
      setActiveTab('campaigns');
    } catch (err: any) {
      toast(err.message || 'Failed to save campaign', 'error', 'Save Error');
    }
  };

  const handleEnrollLeads = async (campaignId: string) => {
    try {
      const res = await enrollLeads(campaignId, []);
      toast(`Enrolled ${res.enrolled} leads into campaign queue.`, 'success', 'Leads Enrolled');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Enrollment failed', 'error', 'Error');
    }
  };

  const handlePause = async (id: string) => {
    try {
      await pauseCampaign(id);
      toast('Campaign paused.', 'info', 'Paused');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Pause failed', 'error', 'Error');
    }
  };

  const handleResume = async (id: string) => {
    try {
      await resumeCampaign(id);
      toast('Campaign resumed.', 'success', 'Resumed');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Resume failed', 'error', 'Error');
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await cancelCampaign(id);
      toast('Campaign cancelled.', 'warning', 'Cancelled');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Cancel failed', 'error', 'Error');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete campaign "${name}"?`)) return;
    try {
      await deleteCampaign(id);
      toast(`Campaign "${name}" deleted.`, 'success', 'Deleted');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Delete failed', 'error', 'Error');
    }
  };

  const handleViewTimeline = async (cmp: EmailCampaign) => {
    setSelectedCampaign(cmp);
    const events = await getTimeline(cmp._id);
    setTimelineEvents(events);
  };

  const filteredCampaigns = campaigns.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredQueue = queueItems.filter(q => {
    return queueStatusFilter === 'ALL' || q.status === queueStatusFilter;
  });

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Send className="w-5 h-5 text-primary animate-pulse" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Campaign Automation Engine</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Schedule multi-step email sequences, rate-limit dispatching, manage business hours, and handle automatic stop rules.
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => {
              setEditingCampaignId(null);
              setCampaignName('Automated Cold Outreach Sequence');
              setActiveTab('builder');
            }}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-primary/20 cursor-pointer"
          >
            <Plus size={15} />
            Create Campaign
          </button>

          <button
            onClick={loadData}
            className="p-2 bg-card border border-card-border hover:bg-muted rounded-xl transition-all"
            title="Refresh Data"
          >
            <RefreshCw size={15} className={`text-muted-foreground ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Top 6 KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Total Campaigns</span>
          <p className="text-xl font-bold font-brand text-foreground">{analytics?.totalCampaigns || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Running</span>
          <p className="text-xl font-bold font-brand text-status-interested">{analytics?.running || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Scheduled</span>
          <p className="text-xl font-bold font-brand text-amber-500">{analytics?.scheduled || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Today Sends</span>
          <p className="text-xl font-bold font-brand text-blue-500">{analytics?.todaySends || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Emails Waiting</span>
          <p className="text-xl font-bold font-brand text-purple-500">{analytics?.emailsWaiting || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Retry Count</span>
          <p className="text-xl font-bold font-brand text-pink-500">{analytics?.retryCount || 0}</p>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex border-b border-card-border gap-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab('campaigns')}
          className={`pb-3 transition-colors flex items-center gap-2 border-b-2 ${
            activeTab === 'campaigns' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Layers size={14} />
          Campaigns ({campaigns.length})
        </button>

        <button
          onClick={() => setActiveTab('builder')}
          className={`pb-3 transition-colors flex items-center gap-2 border-b-2 ${
            activeTab === 'builder' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Sliders size={14} />
          Sequence Builder
        </button>

        <button
          onClick={() => setActiveTab('queue')}
          className={`pb-3 transition-colors flex items-center gap-2 border-b-2 ${
            activeTab === 'queue' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Clock size={14} />
          Live Queue ({queueItems.length})
        </button>
      </div>

      {/* TAB 1: CAMPAIGNS LIST */}
      {activeTab === 'campaigns' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" size={15} />
              <input
                type="text"
                placeholder="Search campaigns..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-card border border-card-border rounded-xl text-xs focus:outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-card border border-card-border px-3 py-2 rounded-xl text-xs font-bold text-foreground focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value="DRAFT">DRAFT</option>
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="RUNNING">RUNNING</option>
              <option value="PAUSED">PAUSED</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCampaigns.map((cmp) => (
              <div key={cmp._id} className="bg-card border border-card-border p-5 rounded-2xl shadow-sm space-y-4 flex flex-col justify-between hover:border-primary/40 transition-all">
                <div className="space-y-3">
                  <div className="flex justify-between items-start">
                    <h3 className="font-bold text-foreground text-sm font-brand line-clamp-1">{cmp.name}</h3>
                    <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${
                      cmp.status === 'RUNNING' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' :
                      cmp.status === 'PAUSED' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                      'bg-muted text-muted-foreground border-card-border'
                    }`}>
                      {cmp.status}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{cmp.description || 'No description provided.'}</p>

                  <div className="grid grid-cols-3 gap-2 text-center text-[10px] bg-muted/20 border border-card-border p-2.5 rounded-xl">
                    <div>
                      <span className="text-muted-foreground block text-[9px] uppercase font-bold">Leads</span>
                      <strong className="text-foreground">{cmp.leadsCount}</strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[9px] uppercase font-bold">Sent</span>
                      <strong className="text-status-interested">{cmp.sentCount}</strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[9px] uppercase font-bold">Steps</span>
                      <strong className="text-primary">{cmp.steps?.length || 0}</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-card-border text-xs font-bold gap-1.5">
                  <button
                    onClick={() => handleEnrollLeads(cmp._id)}
                    className="py-1.5 px-2 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-[10px] flex items-center gap-1"
                  >
                    <Plus size={12} /> Enroll Leads
                  </button>

                  {cmp.status === 'RUNNING' ? (
                    <button onClick={() => handlePause(cmp._id)} className="p-1.5 bg-card border border-card-border hover:bg-amber-500/10 text-amber-500 rounded-lg text-[10px]" title="Pause">
                      <Pause size={12} />
                    </button>
                  ) : (
                    <button onClick={() => handleResume(cmp._id)} className="p-1.5 bg-card border border-card-border hover:bg-status-interested/10 text-status-interested rounded-lg text-[10px]" title="Resume">
                      <Play size={12} />
                    </button>
                  )}

                  <button onClick={() => handleViewTimeline(cmp)} className="p-1.5 bg-card border border-card-border hover:bg-muted text-muted-foreground rounded-lg text-[10px]" title="Timeline">
                    <Eye size={12} />
                  </button>

                  <button onClick={() => handleDelete(cmp._id, cmp.name)} className="p-1.5 bg-card border border-card-border hover:bg-status-lost/10 text-status-lost rounded-lg text-[10px]" title="Delete">
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: SEQUENCE BUILDER */}
      {activeTab === 'builder' && (
        <div className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-6 text-xs max-w-4xl mx-auto">
          <div className="border-b border-card-border pb-3 flex justify-between items-center">
            <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
              <Sliders size={16} className="text-primary" />
              Campaign Automation Sequence Builder
            </h3>
            <span className="px-2.5 py-1 text-[10px] font-bold bg-primary/10 text-primary rounded-full border border-primary/20">
              Multi-Step Sequence
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">Campaign Name</label>
              <input
                type="text"
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-muted-foreground block">Schedule Mode</label>
              <select
                value={scheduleMode}
                onChange={(e: any) => setScheduleMode(e.target.value)}
                className="w-full p-2.5 border border-card-border rounded-xl bg-background font-semibold text-foreground focus:outline-none"
              >
                <option value="IMMEDIATE">Send Immediately</option>
                <option value="SCHEDULED">Specific Date & Time</option>
                <option value="BUSINESS_HOURS">Business Hours Only</option>
              </select>
            </div>
          </div>

          {/* Business Hours Controls */}
          <div className="p-4 border border-card-border rounded-xl bg-background space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-bold text-foreground font-brand">Business Hours Constraint (Mon - Fri)</span>
              <button
                type="button"
                onClick={() => setBusinessHoursEnabled(!businessHoursEnabled)}
                className={`px-3 py-1 text-[10px] font-bold rounded-full border ${
                  businessHoursEnabled ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : 'bg-muted text-muted-foreground'
                }`}
              >
                {businessHoursEnabled ? 'ENABLED (09:00 - 18:00)' : 'DISABLED'}
              </button>
            </div>
          </div>

          {/* Sequence Steps */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-foreground font-brand">Sequence Email Steps ({steps.length})</h4>
              <button
                type="button"
                onClick={() => setSteps([...steps, { stepNumber: steps.length + 1, subject: 'Follow-up Email', body: 'Hi team,\n\nFollowing up...', delayMinutes: 2880 }])}
                className="px-3 py-1.5 bg-primary/10 text-primary font-bold rounded-xl flex items-center gap-1 hover:bg-primary/20"
              >
                <Plus size={13} /> Add Step
              </button>
            </div>

            {steps.map((st, idx) => (
              <div key={idx} className="p-4 border border-card-border rounded-xl bg-background space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-foreground font-brand">Step {st.stepNumber}</span>
                  <span className="text-[10px] font-mono text-muted-foreground">Delay: {st.delayMinutes / 1440} Days ({st.delayMinutes} mins)</span>
                </div>

                <input
                  type="text"
                  value={st.subject}
                  onChange={(e) => {
                    const newSteps = [...steps];
                    newSteps[idx].subject = e.target.value;
                    setSteps(newSteps);
                  }}
                  className="w-full p-2 border border-card-border rounded-lg bg-card text-xs font-semibold"
                  placeholder="Subject Line..."
                />

                <textarea
                  rows={3}
                  value={st.body}
                  onChange={(e) => {
                    const newSteps = [...steps];
                    newSteps[idx].body = e.target.value;
                    setSteps(newSteps);
                  }}
                  className="w-full p-2 border border-card-border rounded-lg bg-card text-xs font-mono"
                  placeholder="Email Body Content..."
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 border-t border-card-border pt-4">
            <button
              onClick={handleSaveCampaign}
              className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl shadow-md cursor-pointer"
            >
              Save Campaign Sequence
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: LIVE QUEUE MONITOR */}
      {activeTab === 'queue' && (
        <div className="bg-card border border-card-border rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-card-border pb-3">
            <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
              <Clock size={16} className="text-purple-500" />
              Live Campaign Queue Monitor
            </h3>

            <select
              value={queueStatusFilter}
              onChange={(e) => setQueueStatusFilter(e.target.value)}
              className="bg-background border border-card-border px-3 py-1.5 rounded-xl text-xs font-bold text-foreground"
            >
              <option value="ALL">All States</option>
              <option value="queued">queued</option>
              <option value="sending">sending</option>
              <option value="sent">sent</option>
              <option value="failed">failed</option>
              <option value="retrying">retrying</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/30 border-b border-card-border text-[10px] uppercase font-bold text-muted-foreground">
                <tr>
                  <th className="p-3">Campaign</th>
                  <th className="p-3">Recipient</th>
                  <th className="p-3">Step</th>
                  <th className="p-3">Scheduled For</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border text-[11px]">
                {filteredQueue.map((item) => (
                  <tr key={item._id} className="hover:bg-muted/20">
                    <td className="p-3 font-bold text-foreground">{item.campaignId?.name || 'Campaign'}</td>
                    <td className="p-3 font-mono text-muted-foreground">{item.recipientEmail}</td>
                    <td className="p-3 font-bold">Step {item.stepNumber}</td>
                    <td className="p-3 text-muted-foreground">{new Date(item.scheduledFor).toLocaleString()}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${
                        item.status === 'sent' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' :
                        item.status === 'sending' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                        item.status === 'retrying' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                        'bg-muted text-muted-foreground border-card-border'
                      }`}>
                        {item.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TIMELINE MODAL */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-xl w-full shadow-2xl space-y-4 text-left text-xs max-h-[80vh] overflow-y-auto animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground text-sm font-brand">Timeline: {selectedCampaign.name}</h3>
              <button onClick={() => setSelectedCampaign(null)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              {timelineEvents.map((ev, idx) => (
                <div key={idx} className="p-3 border border-card-border rounded-xl bg-background space-y-1">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-primary text-xs font-brand">{ev.event}</span>
                    <span className="text-[10px] text-muted-foreground font-mono">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <p className="text-xs text-foreground">{ev.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default CampaignAutomationDashboardPage;
