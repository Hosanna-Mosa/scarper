import { useState, useEffect } from 'react';
import { authApi, leadsApi } from '../api';
import TopNavBar from '../components/TopNavBar.jsx';
import Sidebar from '../components/Sidebar.jsx';

export default function AgentsPage() {
  const [agents, setAgents] = useState([]);
  const [stats, setStats] = useState({ totalLeads: 0, assignedLeads: 0, unassignedLeads: 0, perAgent: [] });
  const [showModal, setShowModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Detail Panel State
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [agentBatches, setAgentBatches] = useState([]);
  const [agentWorkLoading, setAgentWorkLoading] = useState(false);
  const [newPasswordForAgent, setNewPasswordForAgent] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Detailed Work View
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [batchLeads, setBatchLeads] = useState([]);
  const [batchLeadsLoading, setBatchLeadsLoading] = useState(false);

  const fetchData = async () => {
    setFetching(true);
    try {
      const [agentsRes, statsRes] = await Promise.all([
        leadsApi.getAgents(),
        leadsApi.getLeadStats()
      ]);
      
      if (agentsRes.data.success) setAgents(agentsRes.data.data);
      if (statsRes.data.success) setStats(statsRes.data.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateAgent = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const res = await authApi.createUser({
        email: newEmail,
        password: newPassword,
        role: 'agent'
      });

      if (res.data.success) {
        setMessage({ type: 'success', text: 'Agent created successfully!' });
        setNewEmail('');
        setNewPassword('');
        fetchData();
        setTimeout(() => setShowModal(false), 1500);
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to create agent' });
    } finally {
      setLoading(false);
    }
  };

  const getAgentLeadCount = (agentId) => {
    const agentStats = stats.perAgent.find(p => p.agentId === agentId);
    return agentStats ? agentStats.assignedCount : 0;
  };

  const handleAgentClick = async (agent) => {
    setSelectedAgent(agent);
    setAgentWorkLoading(true);
    setAgentBatches([]);
    try {
      const res = await leadsApi.getAgentBatches(agent._id);
      if (res.data.success) {
        setAgentBatches(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch agent batches:', err);
    } finally {
      setAgentWorkLoading(false);
    }
  };

  const handleViewBatchLeads = async (batch) => {
    setSelectedBatch(batch);
    setBatchLeadsLoading(true);
    setBatchLeads([]);
    try {
      const res = await leadsApi.getLeads({ batchId: batch._id });
      if (res.data.success) {
        setBatchLeads(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch batch leads:', err);
    } finally {
      setBatchLeadsLoading(false);
    }
  };

  const handleUpdateAgentPassword = async (e) => {
    e.preventDefault();
    if (!newPasswordForAgent) return;
    setUpdatingPassword(true);
    try {
      const res = await authApi.updatePassword({
        userId: selectedAgent._id,
        newPassword: newPasswordForAgent
      });
      if (res.data.success) {
        alert('Agent password updated successfully!');
        setNewPasswordForAgent('');
      }
    } catch (err) {
      alert('Failed to update password: ' + (err.response?.data?.message || err.message));
    } finally {
      setUpdatingPassword(false);
    }
  };

  const getEfficiencyMetric = (created, completed) => {
    if (!completed) return { text: 'In Progress', color: 'text-blue-500', bg: 'bg-blue-50', label: 'Active' };
    
    const start = new Date(created);
    const end = new Date(completed);
    const diffTime = Math.abs(end - start);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    let label = 'Valid';
    let color = 'text-green-600';
    let bg = 'bg-green-50';

    if (diffDays <= 2) {
      label = 'High Speed';
      color = 'text-purple-600';
      bg = 'bg-purple-50';
    } else if (diffDays > 5) {
      label = 'Slow Progress';
      color = 'text-orange-600';
      bg = 'bg-orange-50';
    }

    return { 
      text: `Completed in ${diffDays} day${diffDays !== 1 ? 's' : ''}`, 
      color, 
      bg, 
      label 
    };
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNavBar activeTab="agents" />
      <div className="flex h-[calc(100vh-64px)] overflow-hidden">
        <Sidebar active="agents" />
        <main className="ml-64 flex-1 p-8 overflow-y-auto">
          <div className="flex justify-between items-end mb-12">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-black text-[#0F2D4A] tracking-tighter">Team Management</h1>
                <span className="px-3 py-1 bg-blue-600 text-white text-[10px] font-black rounded-lg uppercase tracking-widest shadow-lg shadow-blue-200">
                  {agents.length} Active Agents
                </span>
              </div>
              <p className="text-slate-500 font-medium mt-2">Manage your telemarketing workforce and monitor assignments.</p>
            </div>
            <button 
              onClick={() => setShowModal(true)}
              className="bg-[#0F2D4A] text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all flex items-center gap-3 active:scale-95"
            >
              <span className="material-symbols-outlined text-lg">person_add</span> Onboard New Agent
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            {[
              { label: 'Total Workforce', val: agents.length, icon: 'groups', color: 'text-blue-600', bg: 'bg-blue-50' },
              { label: 'Assignments Active', val: stats.assignedLeads, icon: 'assignment_turned_in', color: 'text-green-600', bg: 'bg-green-50' },
              { label: 'System Reach', val: stats.totalLeads, icon: 'hub', color: 'text-purple-600', bg: 'bg-purple-50' },
            ].map((s, i) => (
              <div key={i} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 flex items-center gap-6 group hover:border-blue-200 transition-all">
                <div className={`w-16 h-16 rounded-2xl ${s.bg} flex items-center justify-center group-hover:scale-110 transition-transform duration-500`}>
                  <span className={`material-symbols-outlined text-3xl ${s.color}`}>{s.icon}</span>
                </div>
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{s.label}</p>
                  <p className="text-3xl font-black text-[#0F2D4A] mt-1">{s.val.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
            <div className="px-10 py-8 border-b border-slate-50 flex justify-between items-center">
              <h3 className="font-black text-[#0F2D4A] uppercase tracking-widest text-sm">Authorized Agents</h3>
              <div className="flex items-center gap-2 text-slate-400">
                <span className="material-symbols-outlined text-sm">info</span>
                <span className="text-[10px] font-bold uppercase tracking-tighter">Real-time database sync</span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Agent Identity</th>
                    <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Leads Loaded</th>
                    <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Account Status</th>
                    <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">System Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {fetching ? (
                    <tr>
                      <td colSpan="4" className="px-10 py-20 text-center">
                        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                      </td>
                    </tr>
                  ) : agents.length > 0 ? agents.map((a, i) => (
                    <tr 
                      key={i} 
                      onClick={() => handleAgentClick(a)}
                      className="hover:bg-blue-50/30 transition-all group cursor-pointer"
                    >
                      <td className="px-10 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[#0F2D4A] flex items-center justify-center font-black text-xl border-2 border-white shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                            {a.email[0].toUpperCase()}
                          </div>
                          <div>
                            <span className="font-black text-[#0F2D4A] text-base group-hover:text-blue-600 transition-colors block">{a.email}</span>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">System Agent ID: {a._id.slice(-6)}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-10 py-6">
                        <div className="flex items-center gap-2">
                          <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black text-xs">
                            {getAgentLeadCount(a._id)}
                          </span>
                          <span className="text-xs font-bold text-slate-500 uppercase tracking-tighter">Assigned Leads</span>
                        </div>
                      </td>
                      <td className="px-10 py-6">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                          <span className="text-sm font-black text-[#0F2D4A]">Authorized</span>
                        </div>
                      </td>
                      <td className="px-10 py-6 text-right">
                        <button className="text-slate-300 hover:text-blue-600 transition-colors mr-4">
                          <span className="material-symbols-outlined">chevron_right</span>
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            // Logic to delete agent
                          }}
                          className="text-slate-200 hover:text-red-500 transition-colors"
                        >
                          <span className="material-symbols-outlined">delete</span>
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan="4" className="px-10 py-20 text-center text-slate-400 font-bold uppercase tracking-widest text-sm">
                        No agents found. Start by onboarding your first team member.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Agent Detail Side Panel */}
          {selectedAgent && (
            <div className="fixed inset-0 z-[110] overflow-hidden flex justify-end">
              <div 
                className="absolute inset-0 bg-[#0F2D4A]/60 backdrop-blur-sm animate-in fade-in duration-300"
                onClick={() => setSelectedAgent(null)}
              ></div>
              <div className="relative w-full max-w-xl bg-white h-full shadow-2xl animate-in slide-in-from-right duration-500 flex flex-col">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-[1.2rem] bg-blue-600 text-white flex items-center justify-center font-black text-2xl">
                      {selectedAgent.email[0].toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-[#0F2D4A] tracking-tighter">{selectedAgent.email}</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-0.5">Workforce Performance Profile</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedAgent(null)}
                    className="w-10 h-10 rounded-full bg-slate-50 text-slate-400 hover:bg-slate-100 flex items-center justify-center transition-all"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-8 space-y-10">
                  {/* Account Security Section */}
                  <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                    <div className="flex items-center gap-2 mb-4">
                      <span className="material-symbols-outlined text-blue-600 text-sm">lock</span>
                      <h4 className="text-[10px] font-black text-[#0F2D4A] uppercase tracking-[0.2em]">Security Management</h4>
                    </div>
                    <form onSubmit={handleUpdateAgentPassword} className="flex gap-3">
                      <input 
                        type="text"
                        placeholder="Set new secure access key..."
                        className="flex-1 px-5 py-3 rounded-xl bg-white border border-slate-200 focus:border-blue-600 outline-none text-sm font-bold"
                        value={newPasswordForAgent}
                        onChange={(e) => setNewPasswordForAgent(e.target.value)}
                      />
                      <button 
                        disabled={updatingPassword}
                        className="bg-[#0F2D4A] text-white px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all disabled:opacity-50"
                      >
                        {updatingPassword ? 'Saving...' : 'Update'}
                      </button>
                    </form>
                  </div>

                  {/* Agent Work (Batches) */}
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-blue-600 text-sm">inventory_2</span>
                        <h4 className="text-[10px] font-black text-[#0F2D4A] uppercase tracking-[0.2em]">Assignment Batches</h4>
                      </div>
                      <span className="text-[10px] font-black text-slate-400">{agentBatches.length} Groups</span>
                    </div>

                    <div className="space-y-4">
                      {agentWorkLoading ? (
                        <div className="py-20 text-center text-slate-400 font-bold uppercase tracking-widest text-[10px]">Synchronizing performance data...</div>
                      ) : agentBatches.length > 0 ? agentBatches.map((batch, i) => (
                        <div key={i} className="bg-white border border-slate-100 rounded-[2rem] overflow-hidden shadow-sm hover:shadow-md transition-all group">
                          {/* Batch Header */}
                          <div className="p-6 bg-slate-50/50 flex items-center justify-between border-b border-slate-100">
                            <div>
                              <p className="text-[9px] font-black text-blue-600 uppercase tracking-widest">{batch.batchName}</p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {batch.missionNames.map((m, idx) => (
                                  <span key={idx} className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-md text-[8px] font-black uppercase">{m}</span>
                                ))}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-[18px] font-black text-[#0F2D4A] leading-none">{batch.leadCount}</p>
                              <p className="text-[8px] font-bold text-slate-400 uppercase mt-1">Leads Assigned</p>
                            </div>
                          </div>
                          
                          {/* Batch Stats */}
                          <div className="p-6 grid grid-cols-3 gap-4">
                            {[
                              { label: 'Interested', val: batch.stats['Interested'] || 0, color: 'text-green-600', bg: 'bg-green-50' },
                              { label: 'Has Website', val: batch.stats['Already has Website'] || 0, color: 'text-purple-600', bg: 'bg-purple-50' },
                              { label: 'Not Interested', val: batch.stats['Not Interested'] || 0, color: 'text-red-600', bg: 'bg-red-50' },
                            ].map((s, idx) => (
                              <div key={idx} className={`${s.bg} p-3 rounded-2xl`}>
                                <p className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">{s.label}</p>
                                <p className={`text-xl font-black ${s.color}`}>{s.val}</p>
                              </div>
                            ))}
                          </div>

                          <div className="px-6 pb-5 flex justify-between items-end border-t border-slate-50 pt-4">
                             <div>
                               <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Batch Timeline</p>
                               <div className="flex items-center gap-3">
                                 <span className="text-[10px] font-bold text-[#0F2D4A]">Created: {new Date(batch.createdAt).toLocaleDateString()}</span>
                                 <div className="h-3 w-px bg-slate-200"></div>
                                 <span className={`text-[10px] font-black ${getEfficiencyMetric(batch.createdAt, batch.completedAt).color}`}>
                                   {getEfficiencyMetric(batch.createdAt, batch.completedAt).text}
                                 </span>
                               </div>
                             </div>
                             <div className="flex items-center gap-3">
                                <span className={`px-2 py-1 rounded-md text-[8px] font-black uppercase tracking-widest ${getEfficiencyMetric(batch.createdAt, batch.completedAt).bg} ${getEfficiencyMetric(batch.createdAt, batch.completedAt).color}`}>
                                   {getEfficiencyMetric(batch.createdAt, batch.completedAt).label}
                                </span>
                                <button 
                                  onClick={() => handleViewBatchLeads(batch)}
                                  className="text-blue-600 hover:text-blue-700 font-black text-[10px] uppercase tracking-widest flex items-center gap-1 transition-all"
                                >
                                  Analyze
                                  <span className="material-symbols-outlined text-[14px]">chevron_right</span>
                                </button>
                             </div>
                          </div>
                        </div>
                      )) : (
                        <div className="py-12 border-2 border-dashed border-slate-100 rounded-[2rem] text-center">
                          <span className="material-symbols-outlined text-slate-200 text-4xl mb-2">work_off</span>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No batches found</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Batch Detailed Responses Side Panel */}
          {selectedBatch && (
            <div className="fixed inset-0 z-[120] overflow-hidden flex justify-end">
              <div 
                className="absolute inset-0 bg-white/40 backdrop-blur-sm animate-in fade-in duration-300"
                onClick={() => setSelectedBatch(null)}
              ></div>
              <div className="relative w-full max-w-2xl bg-white h-full shadow-[0_0_100px_rgba(0,0,0,0.1)] border-l border-slate-100 animate-in slide-in-from-right duration-500 flex flex-col">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-[#0F2D4A] text-white flex items-center justify-center font-black">
                      <span className="material-symbols-outlined">inventory_2</span>
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-[#0F2D4A] tracking-tighter">{selectedBatch.batchName} Analysis</h3>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-0.5">Granular User Responses & Outcomes</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedBatch(null)}
                    className="w-10 h-10 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center shadow-sm border border-slate-100 transition-all"
                  >
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                  {batchLeadsLoading ? (
                    <div className="py-32 text-center">
                      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Extracting granular data...</p>
                    </div>
                  ) : batchLeads.length > 0 ? batchLeads.map((lead, i) => (
                    <div key={i} className="p-6 bg-white border border-slate-100 rounded-3xl shadow-sm hover:border-blue-400 transition-all group">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-lg ${lead.source === 'GoogleMaps' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                            {lead.businessName?.[0]}
                          </div>
                          <div>
                            <p className="font-black text-[#0F2D4A] group-hover:text-blue-600 transition-colors text-sm">{lead.businessName}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">{lead.city} • {lead.source}</p>
                          </div>
                        </div>
                        <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider ${
                          lead.status === 'Interested' ? 'bg-green-100 text-green-700 ring-4 ring-green-50' : 
                          lead.status === 'Already has Website' ? 'bg-purple-50 text-purple-600' :
                          lead.status === 'Not Interested' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                        }`}>
                          {lead.status === 'Interested' ? 'Priority: Interested' : lead.status}
                        </span>
                      </div>

                      {/* Detail: User Response / Agent Note */}
                      <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 mt-4 relative">
                        <span className="absolute -top-2 left-4 px-2 bg-white text-[8px] font-black text-blue-600 uppercase tracking-widest border border-slate-100 rounded-md">User Response Details</span>
                        <p className="text-xs font-bold text-slate-600 leading-relaxed italic">
                          {lead.notes || "No detailed notes provided yet."}
                        </p>
                        <div className="mt-3 flex items-center justify-between border-t border-slate-200/50 pt-3">
                           <div className="flex items-center gap-1 text-slate-400">
                              <span className="material-symbols-outlined text-xs">schedule</span>
                              <span className="text-[8px] font-bold uppercase tracking-tighter">
                                {lead.lastCalledAt ? `Last Contact: ${new Date(lead.lastCalledAt).toLocaleString()}` : 'Awaiting First Call'}
                              </span>
                           </div>
                           <span className="px-2 py-0.5 bg-blue-100/50 text-blue-600 rounded text-[8px] font-black uppercase">
                              {lead.missionName}
                           </span>
                        </div>
                      </div>
                    </div>
                  )) : (
                    <div className="py-20 text-center opacity-30">
                       <span className="material-symbols-outlined text-6xl">search_off</span>
                       <p className="font-black uppercase tracking-widest text-slate-400 mt-4">No granular records found</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Create Agent Modal */}
          {showModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-[#0F2D4A]/80 backdrop-blur-md animate-in fade-in duration-300">
              <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden border border-white/20 animate-in zoom-in-95 duration-300">
                <div className="p-12">
                  <div className="flex justify-between items-center mb-10">
                    <div>
                      <h3 className="text-3xl font-black text-[#0F2D4A] tracking-tighter">New Agent Access</h3>
                      <p className="text-slate-500 text-sm font-medium mt-1">Create a secure portal for your workforce.</p>
                    </div>
                    <button onClick={() => setShowModal(false)} className="w-10 h-10 rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-all flex items-center justify-center">
                      <span className="material-symbols-outlined">close</span>
                    </button>
                  </div>

                  {message.text && (
                    <div className={`mb-8 p-5 rounded-2xl text-sm font-black flex items-center gap-3 ${
                      message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'
                    }`}>
                      <span className="material-symbols-outlined">{message.type === 'success' ? 'check_circle' : 'error'}</span>
                      {message.text}
                    </div>
                  )}

                  <form className="space-y-6" onSubmit={handleCreateAgent}>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Agent Email Address</label>
                      <input
                        required
                        type="email"
                        className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none mt-2 transition-all font-bold text-[#0F2D4A]"
                        placeholder="agent.name@company.com"
                        value={newEmail}
                        onChange={(e) => setNewEmail(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Secure Access Key</label>
                      <input
                        required
                        type="text"
                        className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none mt-2 transition-all font-bold text-[#0F2D4A]"
                        placeholder="••••••••"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                      />
                    </div>
                    <button
                      disabled={loading}
                      className="w-full py-5 bg-[#0F2D4A] text-white font-black rounded-2xl shadow-2xl shadow-blue-200/50 hover:bg-slate-800 transition-all disabled:opacity-50 mt-6 uppercase tracking-widest text-xs"
                    >
                      {loading ? 'Authorizing...' : 'Authorize Agent Access'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
