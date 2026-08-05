import React, { useEffect, useState } from 'react';
import { 
  Kanban, ListFilter, Plus, Search, RefreshCw, Sparkles, 
  TrendingUp, Calendar, CheckSquare, Building, X
} from 'lucide-react';
import { useDealManagement, Deal, Task, Meeting, DealAnalytics } from '../../../hooks/useDealManagement';
import { useToast } from '../../../components/Toast';

const DEFAULT_STAGES = [
  'New Lead', 'Contacted', 'Qualified', 'Meeting Scheduled', 
  'Proposal Sent', 'Negotiation', 'Won', 'Lost'
];

const SalesPipelinePage: React.FC = () => {
  const { toast } = useToast();
  const {
    getAnalytics, getDeals, createDeal, updateDealStage,
    getTasks, createTask, getMeetings, createMeeting, loading
  } = useDealManagement();

  // State
  const [activeTab, setActiveTab] = useState<'kanban' | 'list' | 'tasks' | 'forecast'>('kanban');
  const [analytics, setAnalytics] = useState<DealAnalytics | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [scoreFilter, setScoreFilter] = useState('ALL');

  // Modals State
  const [isNewDealOpen, setIsNewDealOpen] = useState(false);
  const [dealName, setDealName] = useState('');
  const [company, setCompany] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [dealValue, setDealValue] = useState(25000);
  const [initialStage, setInitialStage] = useState('New Lead');

  const [isTaskOpen, setIsTaskOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskType, setTaskType] = useState<'Call' | 'Meeting' | 'Email' | 'Reminder' | 'Follow-up'>('Follow-up');

  const [isMeetingOpen, setIsMeetingOpen] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingDate, setMeetingDate] = useState('2026-08-05');
  const [meetingTime, setMeetingTime] = useState('11:00 AM');

  const loadData = async () => {
    try {
      const [anData, dData, tData, mData] = await Promise.all([
        getAnalytics(),
        getDeals({ search: searchQuery, score: scoreFilter }),
        getTasks(),
        getMeetings()
      ]);
      setAnalytics(anData);
      setDeals(dData);
      setTasks(tData);
      setMeetings(mData);
    } catch (err: any) {
      toast(err.message || 'Failed to load deal management data', 'error', 'Error');
    }
  };

  useEffect(() => {
    loadData();
  }, [scoreFilter]);

  const handleMoveStage = async (dealId: string, newStage: string) => {
    try {
      await updateDealStage(dealId, newStage);
      toast(`Deal moved to stage: ${newStage}`, 'success', 'Stage Updated');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to move deal stage', 'error', 'Error');
    }
  };

  const handleCreateDeal = async () => {
    if (!dealName || !company) {
      toast('Deal Name and Company are required.', 'error', 'Validation Error');
      return;
    }
    try {
      await createDeal({
        dealName,
        company,
        contactName,
        contactEmail,
        value: Number(dealValue),
        stageName: initialStage
      });
      toast('New sales deal created successfully.', 'success', 'Deal Created');
      setIsNewDealOpen(false);
      setDealName('');
      setCompany('');
      setContactName('');
      setContactEmail('');
      setDealValue(25000);
      loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to create deal', 'error', 'Error');
    }
  };

  const handleCreateTask = async () => {
    if (!taskTitle) return;
    try {
      await createTask({
        title: taskTitle,
        type: taskType
      });
      toast('Task added successfully.', 'success', 'Task Created');
      setIsTaskOpen(false);
      setTaskTitle('');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to create task', 'error', 'Error');
    }
  };

  const handleCreateMeeting = async () => {
    if (!meetingTitle) return;
    try {
      await createMeeting({
        title: meetingTitle,
        date: meetingDate,
        time: meetingTime
      });
      toast('Meeting scheduled successfully.', 'success', 'Meeting Scheduled');
      setIsMeetingOpen(false);
      setMeetingTitle('');
      loadData();
    } catch (err: any) {
      toast(err.message || 'Failed to schedule meeting', 'error', 'Error');
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Kanban className="w-5 h-5 text-primary animate-pulse" />
            <h2 className="text-xl font-bold font-brand tracking-tight">Sales Pipeline & Deal Management</h2>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-0.5">
            Manage deal pipelines, AI opportunity scores, meetings, tasks, and revenue forecasts.
          </p>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto">
          <button
            onClick={() => setIsNewDealOpen(true)}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-primary/20 cursor-pointer"
          >
            <Plus size={15} />
            Create Deal
          </button>

          <button
            onClick={() => setIsTaskOpen(true)}
            className="px-3 py-2 bg-card border border-card-border hover:bg-muted text-foreground text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <CheckSquare size={14} />
            Add Task
          </button>

          <button
            onClick={() => setIsMeetingOpen(true)}
            className="px-3 py-2 bg-card border border-card-border hover:bg-muted text-foreground text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Calendar size={14} />
            Meeting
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

      {/* Top Revenue & Pipeline Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Pipeline Value</span>
          <p className="text-lg font-bold font-brand text-primary">₹{(analytics?.pipelineValue || 0).toLocaleString()}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Forecast Revenue</span>
          <p className="text-lg font-bold font-brand text-amber-500">₹{(analytics?.forecastValue || 0).toLocaleString()}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Won Revenue</span>
          <p className="text-lg font-bold font-brand text-status-interested">₹{(analytics?.wonRevenue || 0).toLocaleString()}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Open Deals</span>
          <p className="text-lg font-bold font-brand text-foreground">{analytics?.openDeals || 0}</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Win Rate</span>
          <p className="text-lg font-bold font-brand text-blue-500">{analytics?.winRate || 0}%</p>
        </div>

        <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">Avg Deal Size</span>
          <p className="text-lg font-bold font-brand text-purple-500">₹{(analytics?.avgDealSize || 0).toLocaleString()}</p>
        </div>
      </div>

      {/* View Switcher Tabs */}
      <div className="flex border-b border-card-border gap-6 text-xs font-bold">
        <button
          onClick={() => setActiveTab('kanban')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'kanban' ? 'border-b-2 border-primary text-primary font-brand' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <Kanban size={15} /> Kanban Board
        </button>

        <button
          onClick={() => setActiveTab('list')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'list' ? 'border-b-2 border-primary text-primary font-brand' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <ListFilter size={15} /> All Deals Table ({deals.length})
        </button>

        <button
          onClick={() => setActiveTab('tasks')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'tasks' ? 'border-b-2 border-primary text-primary font-brand' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <CheckSquare size={15} /> Tasks & Meetings
        </button>

        <button
          onClick={() => setActiveTab('forecast')}
          className={`pb-3 transition-all flex items-center gap-1.5 cursor-pointer ${
            activeTab === 'forecast' ? 'border-b-2 border-primary text-primary font-brand' : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          <TrendingUp size={15} /> Revenue Forecast
        </button>
      </div>

      {/* VIEW 1: KANBAN BOARD */}
      {activeTab === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-6 min-h-[550px]">
          {DEFAULT_STAGES.map((stage) => {
            const stageDeals = deals.filter(d => d.stageName === stage);
            const totalStageValue = stageDeals.reduce((acc, d) => acc + d.value, 0);

            return (
              <div key={stage} className="min-w-[280px] max-w-[280px] bg-card border border-card-border rounded-2xl p-3 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-card-border pb-2 text-xs">
                    <span className="font-bold text-foreground font-brand">{stage}</span>
                    <span className="px-2 py-0.5 bg-primary/10 text-primary font-bold rounded-full text-[10px]">
                      {stageDeals.length} • ₹{totalStageValue.toLocaleString()}
                    </span>
                  </div>

                  <div className="space-y-2.5 max-h-[480px] overflow-y-auto pr-1">
                    {stageDeals.map((deal) => (
                      <div key={deal._id} className="p-3 bg-background border border-card-border rounded-xl space-y-2 hover:border-primary transition-all shadow-sm">
                        <div className="flex justify-between items-start">
                          <h4 className="font-bold text-foreground text-xs font-brand line-clamp-1">{deal.dealName}</h4>
                          <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${
                            deal.aiOpportunityScore === 'HOT' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' :
                            deal.aiOpportunityScore === 'WARM' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                            'bg-muted text-muted-foreground border-card-border'
                          }`}>
                            {deal.aiOpportunityScore}
                          </span>
                        </div>

                        <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <Building size={12} /> {deal.company}
                        </p>

                        <div className="flex justify-between items-center text-[11px] font-mono pt-1 border-t border-card-border">
                          <span className="font-bold text-primary">₹{deal.value.toLocaleString()}</span>
                          <span className="text-muted-foreground text-[10px]">{deal.probability}% win</span>
                        </div>

                        {/* AI Next Best Action Callout */}
                        <div className="p-2 bg-primary/5 border border-primary/20 rounded-lg text-[10px] space-y-0.5">
                          <span className="font-bold text-primary flex items-center gap-1">
                            <Sparkles size={10} /> AI Next Action
                          </span>
                          <p className="text-foreground font-medium line-clamp-2">{deal.aiNextBestAction}</p>
                        </div>

                        {/* Move Stage Selector */}
                        <div className="flex items-center gap-1 pt-1">
                          <select
                            value={deal.stageName}
                            onChange={(e) => handleMoveStage(deal._id, e.target.value)}
                            className="w-full text-[10px] p-1 bg-muted/40 border border-card-border rounded-lg font-semibold text-foreground focus:outline-none"
                          >
                            {DEFAULT_STAGES.map((s) => (
                              <option key={s} value={s}>Move to: {s}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}

                    {stageDeals.length === 0 && (
                      <div className="p-6 text-center text-muted-foreground text-xs border border-dashed border-card-border rounded-xl">
                        No deals in stage
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: DEALS TABLE */}
      {activeTab === 'list' && (
        <div className="bg-card border border-card-border rounded-2xl p-4 space-y-4 shadow-sm text-xs">
          <div className="flex justify-between items-center">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
              <input
                type="text"
                placeholder="Search deals..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loadData()}
                className="w-full pl-9 pr-3 py-1.5 bg-background border border-card-border rounded-xl focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-card-border text-[10px] uppercase font-bold text-muted-foreground">
                  <th className="py-2 px-3">Deal Name</th>
                  <th className="py-2 px-3">Company</th>
                  <th className="py-2 px-3">Value</th>
                  <th className="py-2 px-3">Stage</th>
                  <th className="py-2 px-3">AI Score</th>
                  <th className="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {deals.map((d) => (
                  <tr key={d._id} className="hover:bg-muted/20">
                    <td className="py-2.5 px-3 font-bold text-foreground">{d.dealName}</td>
                    <td className="py-2.5 px-3 text-muted-foreground">{d.company}</td>
                    <td className="py-2.5 px-3 font-bold text-primary font-mono">₹{d.value.toLocaleString()}</td>
                    <td className="py-2.5 px-3 font-semibold">{d.stageName}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${
                        d.aiOpportunityScore === 'HOT' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' :
                        d.aiOpportunityScore === 'WARM' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {d.aiOpportunityScore}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-foreground">{d.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: TASKS & MEETINGS */}
      {activeTab === 'tasks' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          {/* Tasks List */}
          <div className="bg-card border border-card-border p-4 rounded-2xl space-y-3">
            <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-1.5">
              <CheckSquare size={16} className="text-primary" /> Sales Tasks ({tasks.length})
            </h3>
            <div className="space-y-2">
              {tasks.map((t) => (
                <div key={t._id} className="p-3 bg-background border border-card-border rounded-xl flex justify-between items-center">
                  <div>
                    <p className="font-bold text-foreground">{t.title}</p>
                    <span className="text-[10px] text-muted-foreground">{t.type} • Priority: {t.priority}</span>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-primary/10 text-primary rounded-full">{t.status}</span>
                </div>
              ))}
              {tasks.length === 0 && <p className="text-muted-foreground p-4 text-center">No sales tasks found.</p>}
            </div>
          </div>

          {/* Meetings List */}
          <div className="bg-card border border-card-border p-4 rounded-2xl space-y-3">
            <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-1.5">
              <Calendar size={16} className="text-primary" /> Scheduled Meetings ({meetings.length})
            </h3>
            <div className="space-y-2">
              {meetings.map((m) => (
                <div key={m._id} className="p-3 bg-background border border-card-border rounded-xl space-y-1">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-foreground">{m.title}</span>
                    <span className="text-[10px] text-primary font-mono">{m.date} {m.time}</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground font-mono truncate">{m.meetingLink}</p>
                </div>
              ))}
              {meetings.length === 0 && <p className="text-muted-foreground p-4 text-center">No scheduled meetings found.</p>}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 4: REVENUE FORECAST */}
      {activeTab === 'forecast' && (
        <div className="bg-card border border-card-border p-6 rounded-2xl space-y-4 text-xs">
          <h3 className="font-bold text-foreground text-base font-brand flex items-center gap-2">
            <TrendingUp className="text-primary" size={18} /> Revenue Forecast & Sales Velocity Model
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-background border border-card-border rounded-xl space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">Weighted Forecast</span>
              <p className="text-2xl font-bold font-brand text-amber-500">₹{(analytics?.forecastValue || 0).toLocaleString()}</p>
              <p className="text-[10px] text-muted-foreground">Based on stage probability multiplier</p>
            </div>

            <div className="p-4 bg-background border border-card-border rounded-xl space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">Total Pipeline</span>
              <p className="text-2xl font-bold font-brand text-primary">₹{(analytics?.pipelineValue || 0).toLocaleString()}</p>
              <p className="text-[10px] text-muted-foreground">Active unclosed opportunities</p>
            </div>

            <div className="p-4 bg-background border border-card-border rounded-xl space-y-1">
              <span className="text-[10px] uppercase font-bold text-muted-foreground">Closed Won Revenue</span>
              <p className="text-2xl font-bold font-brand text-status-interested">₹{(analytics?.wonRevenue || 0).toLocaleString()}</p>
              <p className="text-[10px] text-muted-foreground">Realized closed deals</p>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NEW DEAL */}
      {isNewDealOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 text-left text-xs animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                <Plus size={16} className="text-primary" /> Create Sales Deal
              </h3>
              <button onClick={() => setIsNewDealOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Deal Name</label>
                <input
                  type="text"
                  value={dealName}
                  onChange={(e) => setDealName(e.target.value)}
                  placeholder="Enterprise CRM Plan"
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl font-semibold text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Company Name</label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Triozen Spa & Wellness"
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl font-semibold text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Deal Value (₹)</label>
                <input
                  type="number"
                  value={dealValue}
                  onChange={(e) => setDealValue(Number(e.target.value))}
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl font-mono text-foreground focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-card-border pt-3">
              <button onClick={() => setIsNewDealOpen(false)} className="px-4 py-2 border border-card-border text-foreground font-bold rounded-xl">Cancel</button>
              <button onClick={handleCreateDeal} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl">Save Deal</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD TASK */}
      {isTaskOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 text-left text-xs animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                <CheckSquare size={16} className="text-primary" /> Create Sales Task
              </h3>
              <button onClick={() => setIsTaskOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Task Title</label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Follow up call with decision maker"
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl font-semibold text-foreground focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-card-border pt-3">
              <button onClick={() => setIsTaskOpen(false)} className="px-4 py-2 border border-card-border text-foreground font-bold rounded-xl">Cancel</button>
              <button onClick={handleCreateTask} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl">Create Task</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SCHEDULE MEETING */}
      {isMeetingOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-card-border rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 text-left text-xs animate-scale-in">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="font-bold text-foreground text-sm font-brand flex items-center gap-2">
                <Calendar size={16} className="text-primary" /> Schedule Meeting
              </h3>
              <button onClick={() => setIsMeetingOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-muted-foreground block">Meeting Subject</label>
                <input
                  type="text"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="30-min Solution Architecture Demo"
                  className="w-full p-2.5 bg-background border border-card-border rounded-xl font-semibold text-foreground focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-card-border pt-3">
              <button onClick={() => setIsMeetingOpen(false)} className="px-4 py-2 border border-card-border text-foreground font-bold rounded-xl">Cancel</button>
              <button onClick={handleCreateMeeting} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white font-bold rounded-xl">Schedule Meeting</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default SalesPipelinePage;
