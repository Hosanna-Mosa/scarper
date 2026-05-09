import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import TopNavBar from '../components/TopNavBar.jsx';
import Sidebar from '../components/Sidebar.jsx';
import { leadsApi } from '../api';

// Custom debounce function to avoid lodash dependency
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

const STATUS_BADGE = {
  New: 'bg-blue-100 text-blue-700',
  Interested: 'bg-green-100 text-green-700',
  FollowUp: 'bg-yellow-100 text-yellow-700',
  'In Progress': 'bg-blue-50 text-blue-500',
  Rejected: 'bg-red-100 text-red-700',
};

export default function LeadsList() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialJobId = queryParams.get('jobId');

  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');
  const [exporting, setExporting] = useState(false);
  const [assignedFilter, setAssignedFilter] = useState(null); // null, 'true', 'false'
  const [websiteFilter, setWebsiteFilter] = useState(null); // null, 'true', 'false'
  
  // Stats State
  const [stats, setStats] = useState({
    totalLeads: 0,
    assignedLeads: 0,
    unassignedLeads: 0,
    perAgent: []
  });
  const [loadingStats, setLoadingStats] = useState(true);

  // Assignment State
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [agents, setAgents] = useState([]);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [selectCount, setSelectCount] = useState('');

  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const res = await leadsApi.getLeadStats();
      if (res.data.success) {
        setStats(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch lead stats:', err);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchLeads = async (currentSearch = '', currentSource = '', currentAssigned = assignedFilter, currentWebsite = websiteFilter) => {
    setLoading(true);
    try {
      const params = {
        search: currentSearch,
        source: currentSource,
        jobId: initialJobId || undefined,
        assigned: currentAssigned !== null ? currentAssigned : undefined,
        hasWebsite: currentWebsite !== null ? currentWebsite : undefined
      };
      const res = await leadsApi.getLeads(params);
      if (res.data.success) {
        setLeads(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAgents = async () => {
    try {
      const res = await leadsApi.getAgents();
      if (res.data.success) setAgents(res.data.data);
    } catch (err) {
      console.error('Failed to fetch agents:', err);
    }
  };

  // Memoized debounced search — avoids lodash dependency
  const debouncedFetch = useCallback(debounce(fetchLeads, 400), [assignedFilter]);

  useEffect(() => {
    fetchLeads(search, source, assignedFilter, websiteFilter);
    fetchAgents();
    fetchStats();
  }, [initialJobId, assignedFilter, websiteFilter]);

  const handleCardClick = (type) => {
    if (type === 'total') setAssignedFilter(null);
    if (type === 'assigned') setAssignedFilter('true');
    if (type === 'unassigned') setAssignedFilter('false');
  };

  const missionInsights = leads.reduce((acc, lead) => {
    const key = lead.jobId || 'legacy';
    if (!acc[key]) {
      acc[key] = {
        jobId: key,
        missionName: lead.missionName || 'Untitled Mission',
        count: 0,
        source: lead.source,
        category: lead.category || 'General'
      };
    }
    acc[key].count += 1;
    return acc;
  }, {});

  const handleBulkSelect = () => {
    const num = parseInt(selectCount);
    if (isNaN(num) || num <= 0) return alert('Please enter a valid number to select');
    
    // Select the first N leads from the current filtered list
    const topLeads = leads.slice(0, num).map(l => l._id);
    setSelectedLeads(topLeads);
    setSelectCount('');
  };

  const handleSelectLead = (id) => {
    setSelectedLeads(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedLeads.length === leads.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(leads.map(l => l._id));
    }
  };

  const handleBulkAssign = async (agentId) => {
    if (!agentId) return;
    setAssigning(true);
    try {
      const res = await leadsApi.assignLeads({
        leadIds: selectedLeads,
        agentId: agentId
      });
      if (res.data.success) {
        alert(res.data.message);
        setSelectedLeads([]);
        setShowAssignModal(false);
        fetchLeads(search, source);
        fetchStats();
      }
    } catch (err) {
      alert('Assignment failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setAssigning(false);
    }
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    debouncedFetch(e.target.value, source);
  };

  const handleSourceChange = (e) => {
    setSource(e.target.value);
    fetchLeads(search, e.target.value);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = {
        search,
        source,
        jobId: initialJobId || undefined,
        hasWebsite: websiteFilter !== null ? websiteFilter : undefined
      };
      const response = await leadsApi.exportLeads(params);
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export leads');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNavBar activeTab="leads" />
      <div className="flex h-[calc(100vh-64px)] overflow-hidden">
        <Sidebar active="leads" />
        <main className="ml-64 flex-1 p-8 overflow-y-auto relative">
          
          {/* Assignment Intelligence Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div 
              onClick={() => handleCardClick('total')}
              className={`p-6 rounded-[2rem] border transition-all cursor-pointer hover:shadow-2xl ${assignedFilter === null ? 'bg-white border-blue-600 ring-4 ring-blue-50' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/40 opacity-70 hover:opacity-100'}`}
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Scraped Pool</p>
              <h3 className="text-3xl font-black text-[#0F2D4A]">{stats.totalLeads.toLocaleString()}</h3>
              <p className="text-[10px] font-bold text-slate-500 mt-2 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span> Total dataset
              </p>
            </div>
            <div 
              onClick={() => handleCardClick('assigned')}
              className={`p-6 rounded-[2rem] border transition-all cursor-pointer hover:shadow-2xl ${assignedFilter === 'true' ? 'bg-white border-green-600 ring-4 ring-green-50' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/40 opacity-70 hover:opacity-100'}`}
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Assigned Records</p>
              <h3 className="text-3xl font-black text-green-600">{stats.assignedLeads.toLocaleString()}</h3>
              <p className="text-[10px] font-bold text-slate-500 mt-2 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> Ownership verified
              </p>
            </div>
            <div 
              onClick={() => handleCardClick('unassigned')}
              className={`p-6 rounded-[2rem] border transition-all cursor-pointer hover:shadow-2xl ${assignedFilter === 'false' ? 'bg-white border-orange-600 ring-4 ring-orange-50' : 'bg-white border-slate-100 shadow-xl shadow-slate-200/40 opacity-70 hover:opacity-100'}`}
            >
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Unassigned Queue</p>
              <h3 className="text-3xl font-black text-orange-600">{stats.unassignedLeads.toLocaleString()}</h3>
              <p className="text-[10px] font-bold text-slate-500 mt-2 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span> Awaiting distribution
              </p>
            </div>
            <div className="bg-[#0F2D4A] p-6 rounded-[2rem] shadow-2xl shadow-blue-900/20 overflow-hidden relative group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
              <p className="text-[10px] font-black text-blue-300 uppercase tracking-[0.2em] mb-1">Agent Workforce</p>
              <h3 className="text-3xl font-black text-white">{stats.perAgent.length}</h3>
              <div className="mt-2 flex -space-x-2">
                {stats.perAgent.slice(0, 3).map((a, i) => (
                  <div key={i} className="w-6 h-6 rounded-lg bg-blue-500 border-2 border-[#0F2D4A] flex items-center justify-center text-[8px] font-black text-white uppercase">
                    {a.email[0]}
                  </div>
                ))}
                {stats.perAgent.length > 3 && <div className="w-6 h-6 rounded-lg bg-slate-700 border-2 border-[#0F2D4A] flex items-center justify-center text-[8px] font-black text-white">+{stats.perAgent.length - 3}</div>}
              </div>
            </div>
          </div>

          {/* Mission Insights Panel */}
          {Object.keys(missionInsights).length > 0 && assignedFilter && (
            <div className="mb-10 bg-white/50 backdrop-blur-sm border border-slate-100 rounded-[2.5rem] p-8 animate-in fade-in slide-in-from-top-4">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-[10px] font-black text-[#0F2D4A] uppercase tracking-[0.2em] flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm text-blue-600">rocket_launch</span>
                  Active Missions in Current Filter
                </h4>
                <button 
                  onClick={() => setAssignedFilter(null)}
                  className="text-[10px] font-black text-blue-600 uppercase hover:underline"
                >
                  Clear All Filters
                </button>
              </div>
              <div className="flex flex-wrap gap-4">
                {Object.values(missionInsights).map((mission, i) => (
                  <div 
                    key={i} 
                    onClick={() => setSearch(mission.missionName)}
                    className="px-5 py-4 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-400 hover:shadow-md transition-all cursor-pointer group min-w-[200px]"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Source: {mission.source}</p>
                        <p className="text-sm font-black text-[#0F2D4A] mt-1 group-hover:text-blue-600 truncate max-w-[200px]">{mission.missionName}</p>
                        <p className="text-[8px] font-bold text-slate-400 mt-0.5">ID: {mission.jobId.slice(-8)}</p>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex flex-col items-center justify-center leading-none">
                        <span className="text-sm font-black">{mission.count}</span>
                        <span className="text-[7px] font-bold uppercase">Leads</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bulk Action Bar */}
          {selectedLeads.length > 0 && (
            <div className="fixed bottom-8 left-[calc(50%+128px)] -translate-x-1/2 bg-[#0F2D4A] text-white px-8 py-5 rounded-[2rem] shadow-[0_20px_50px_rgba(15,45,74,0.4)] z-50 flex items-center gap-10 animate-in slide-in-from-bottom-10 fade-in duration-500 border border-white/10 backdrop-blur-md">
              <div className="flex items-center gap-3 pr-6 border-r border-white/20">
                <span className="material-symbols-outlined text-blue-400">task_alt</span>
                <div>
                  <p className="text-[18px] font-black leading-none">{selectedLeads.length}</p>
                  <p className="text-[8px] font-black text-blue-300 uppercase tracking-widest mt-1">Ready for Assignment</p>
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="space-y-1">
                  <p className="text-[8px] font-black uppercase text-blue-300 tracking-[0.2em]">Deployment Target</p>
                  <select 
                    className="bg-white/5 border border-white/10 rounded-xl text-xs font-black px-4 py-2.5 outline-none focus:ring-2 focus:ring-blue-500 transition-all cursor-pointer hover:bg-white/10"
                    onChange={(e) => handleBulkAssign(e.target.value)}
                    disabled={assigning}
                  >
                    <option value="" className="bg-[#0F2D4A]">Select Destination Agent</option>
                    {agents.map(agent => (
                      <option key={agent._id} value={agent._id} className="bg-[#0F2D4A]">{agent.email}</option>
                    ))}
                  </select>
                </div>
                <button 
                  onClick={() => setSelectedLeads([])}
                  className="w-10 h-10 flex items-center justify-center hover:bg-white/10 rounded-xl transition-colors text-white/40 hover:text-white"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
            </div>
          )}

          <div className="mb-10 flex flex-col xl:flex-row xl:items-end justify-between gap-8">
            <div>
              <h2 className="text-4xl font-black text-[#0F2D4A] tracking-tighter">Inventory Explorer</h2>
              <p className="text-slate-500 font-medium mt-1">Advanced management of harvested lead intelligence.</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-4">
              {/* Batch Selection Utility */}
              <div className="flex items-center gap-2 bg-white px-4 py-3 border border-slate-200 rounded-2xl shadow-xl shadow-slate-200/20">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mr-2">Batch Select</p>
                <input 
                  type="number" 
                  value={selectCount}
                  onChange={(e) => setSelectCount(e.target.value)}
                  placeholder="000"
                  className="w-12 bg-transparent text-[#0F2D4A] font-black text-center outline-none border-b-2 border-blue-600/30 focus:border-blue-600 placeholder:text-slate-300"
                />
                <button 
                  onClick={handleBulkSelect}
                  className="w-8 h-8 flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-lg shadow-blue-200 active:scale-90"
                  title="Auto-select leads"
                >
                  <span className="material-symbols-outlined text-sm">check_circle</span>
                </button>
              </div>

              <div className="relative group">
                <span className="material-symbols-outlined absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-600 transition-colors">search</span>
                <input 
                  className="pl-14 pr-6 py-4 bg-white border border-slate-200 rounded-2xl text-sm w-80 focus:ring-[12px] focus:ring-blue-500/5 focus:border-blue-500 outline-none transition-all shadow-xl shadow-slate-200/20 font-bold text-[#0F2D4A]" 
                  placeholder="Query intelligence..." 
                  value={search}
                  onChange={handleSearchChange}
                />
              </div>

              <select 
                value={source}
                onChange={handleSourceChange}
                className="pl-6 pr-12 py-4 bg-white border border-slate-200 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-600 focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition-all shadow-xl shadow-slate-200/20 appearance-none cursor-pointer"
              >
                <option value="">Global Source</option>
                <option value="GoogleMaps">Google Maps</option>
                <option value="JustDial">JustDial</option>
              </select>

              <select 
                value={websiteFilter || ''}
                onChange={(e) => {
                  setWebsiteFilter(e.target.value || null);
                  fetchLeads(search, source, assignedFilter, e.target.value || null);
                }}
                className="pl-6 pr-12 py-4 bg-white border border-slate-200 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-600 focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 outline-none transition-all shadow-xl shadow-slate-200/20 appearance-none cursor-pointer"
              >
                <option value="">Website Filter</option>
                <option value="true">With Website</option>
                <option value="false">No Website</option>
              </select>

              <button 
                onClick={handleExport}
                disabled={exporting}
                className="px-8 py-4 bg-[#0F2D4A] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] hover:bg-slate-800 transition-all flex items-center gap-3 shadow-2xl shadow-blue-200 disabled:opacity-50 active:scale-95"
              >
                <span className="material-symbols-outlined text-lg">{exporting ? 'sync' : 'database_export'}</span>
                {exporting ? 'Syncing...' : 'Export Dataset'}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-100">
                    <th className="px-6 py-5 w-10">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        checked={selectedLeads.length === leads.length && leads.length > 0}
                        onChange={handleSelectAll}
                      />
                    </th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Business Information</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Location Details</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Status</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Assignment</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="px-8 py-20 text-center">
                        <div className="flex flex-col items-center gap-4">
                          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                          <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Discovering records...</p>
                        </div>
                      </td>
                    </tr>
                  ) : leads.length > 0 ? leads.map((lead) => (
                    <tr key={lead._id} className={`hover:bg-blue-50/30 transition-all group ${selectedLeads.includes(lead._id) ? 'bg-blue-50/50' : ''}`}>
                      <td className="px-6 py-6">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                          checked={selectedLeads.includes(lead._id)}
                          onChange={() => handleSelectLead(lead._id)}
                        />
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg ${lead.source === 'GoogleMaps' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                            {lead.businessName?.[0]}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-[#0F2D4A] group-hover:text-blue-600 transition-colors text-base">{lead.businessName}</p>
                              {lead.reminders?.some(r => !r.isCompleted) && (
                                <span className="w-6 h-6 bg-red-100 text-red-600 rounded-lg flex items-center justify-center animate-pulse" title="Active Reminder">
                                  <span className="material-symbols-outlined text-[14px]">alarm</span>
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">{lead.source}</p>
                              {lead.phone && (
                                <>
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                                  <p className="text-[10px] font-bold text-slate-500">{lead.phone}</p>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-sm font-bold text-slate-700">{lead.city}</p>
                        <p className="text-[11px] font-medium text-slate-400 mt-0.5 truncate max-w-[200px]">{lead.address}</p>
                      </td>
                      <td className="px-8 py-6">
                        <span className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${STATUS_BADGE[lead.status] || 'bg-slate-100 text-slate-600'}`}>
                          {lead.status || 'New'}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        {lead.assignedTo ? (
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-black">
                              <span className="material-symbols-outlined text-xs">person</span>
                            </div>
                            <p className="text-[11px] font-bold text-slate-600">Assigned</p>
                          </div>
                        ) : (
                          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Unassigned</span>
                        )}
                      </td>
                      <td className="px-8 py-6 text-right">
                        <button 
                          onClick={() => navigate(`/lead/${lead._id}`)}
                          className="px-4 py-2 border-2 border-transparent hover:border-blue-600 hover:bg-blue-600 hover:text-white text-blue-600 rounded-xl font-black text-[10px] uppercase tracking-[0.15em] transition-all"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="6" className="px-8 py-32 text-center">
                        <div className="flex flex-col items-center gap-4 opacity-30">
                          <span className="material-symbols-outlined text-6xl">search_off</span>
                          <p className="font-black uppercase tracking-widest text-slate-400">No leads match your criteria</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
