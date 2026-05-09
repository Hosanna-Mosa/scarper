import { useState, useEffect } from 'react';
import TopNavBar from '../components/TopNavBar.jsx';
import Sidebar from '../components/Sidebar.jsx';
import { leadsApi } from '../api';
import { useAuth } from '../context/AuthContext';

export default function AgentDashboard() {
  const { user } = useAuth();
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [totalStats, setTotalStats] = useState({ assigned: 0, interested: 0, pending: 0 });
  
  // Lead Detail View (Side Panel)
  const [activeLead, setActiveLead] = useState(null);
  const [note, setNote] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    fetchBatches();
  }, []);

  const fetchBatches = async () => {
    setLoading(true);
    try {
      // 1. Fetch Batches
      const batchRes = await leadsApi.getAgentBatches(user.id);
      let batchesData = [];
      if (batchRes.data.success) {
        batchesData = batchRes.data.data;
      }

      // 2. Fetch ALL leads to identify unbatched data and set accurate stats
      const allLeadsRes = await leadsApi.getLeads({ agentId: user.id });
      if (allLeadsRes.data.success) {
        const allLeads = allLeadsRes.data.data;
        
        // Calculate Global Stats
        setTotalStats({
          assigned: allLeads.length,
          interested: allLeads.filter(l => l.status === 'Interested').length,
          pending: allLeads.filter(l => l.status === 'New').length
        });

        // If there are leads without a batchId, add a virtual "General Assignments" batch
        const unbatchedLeads = allLeads.filter(l => !l.batchId);
        if (unbatchedLeads.length > 0) {
          batchesData.push({
            _id: 'general',
            batchName: 'General Queue',
            missionNames: ['Legacy Assignments'],
            leadCount: unbatchedLeads.length,
            stats: unbatchedLeads.reduce((acc, l) => {
              acc[l.status] = (acc[l.status] || 0) + 1;
              return acc;
            }, {}),
            isVirtual: true
          });
        }
        
        setBatches(batchesData);
        
        // Default selection logic
        if (batchesData.length > 0 && !selectedBatch) {
          handleBatchSelect(batchesData[0]);
        } else if (batchesData.length === 0) {
          setLeads([]); // No leads at all
        }
      }
    } catch (err) {
      console.error('Failed to fetch workplace data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBatchSelect = async (batch) => {
    setSelectedBatch(batch);
    setLeadsLoading(true);
    try {
      if (batch._id === 'general') {
        // Fetch all leads and filter unbatched
        const res = await leadsApi.getLeads({ agentId: user.id });
        if (res.data.success) {
          setLeads(res.data.data.filter(l => !l.batchId));
        }
      } else {
        const res = await leadsApi.getLeads({ batchId: batch._id });
        if (res.data.success) {
          setLeads(res.data.data);
        }
      }
    } catch (err) {
      console.error('Failed to fetch leads:', err);
    } finally {
      setLeadsLoading(false);
    }
  };

  // Reminders / Callbacks
  const [reminderTime, setReminderTime] = useState('');
  const [reminderNote, setReminderNote] = useState('');

  const handleUpdateStatus = async (leadId, status) => {
    setUpdating(true);
    try {
      const payload = { 
        status, 
        notes: note 
      };

      // If a reminder time is set, add it
      if (reminderTime) {
        payload.reminder = {
          time: new Date(reminderTime),
          note: reminderNote || `Scheduled Meeting for: ${activeLead.businessName}`
        };
      }

      const res = await leadsApi.updateWork(leadId, payload);
      if (res.data.success) {
        setLeads(leads.map(l => l._id === leadId ? { ...l, status, notes: note, lastCalledAt: new Date() } : l));
        setActiveLead(null);
        setNote('');
        setReminderTime('');
        setReminderNote('');
        fetchBatches();
      }
    } catch (err) {
      alert('Update failed: ' + (err.response?.data?.message || err.message));
    } finally {
      setUpdating(false);
    }
  };

  const stats = [
    { label: 'Assigned Today', val: totalStats.assigned, icon: 'assignment', color: 'text-blue-600' },
    { label: 'Interested', val: totalStats.interested, icon: 'verified', color: 'text-green-600' },
    { label: 'Pending', val: totalStats.pending, icon: 'pending', color: 'text-orange-500' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar active="dashboard" />
      <div className="flex-1 ml-64">
        
        <main className="p-8 space-y-8 max-w-[1600px] mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-black text-[#0F2D4A] tracking-tight">Agent Workplace</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                <p className="text-slate-500 font-bold uppercase tracking-widest text-[9px]">
                  {user?.email} • Live Portfolio
                </p>
              </div>
            </div>
            <div className="flex gap-4">
               {stats.map((s, i) => (
                 <div key={i} className="bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                    <span className={`material-symbols-outlined ${s.color}`}>{s.icon}</span>
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{s.label}</p>
                       <p className="text-xl font-black text-[#0F2D4A]">{s.val}</p>
                    </div>
                 </div>
               ))}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-8">
            {/* Left: Batches List */}
            <div className="col-span-12 lg:col-span-4 space-y-6">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 text-sm">inventory_2</span>
                <h4 className="text-[10px] font-black text-[#0F2D4A] uppercase tracking-[0.2em]">My Assignment Batches</h4>
              </div>

              <div className="space-y-4">
                {loading ? (
                  <div className="py-20 text-center text-slate-300 font-bold uppercase tracking-widest text-[10px]">Loading batches...</div>
                ) : batches.map((batch, i) => (
                  <button 
                    key={i}
                    onClick={() => handleBatchSelect(batch)}
                    className={`w-full text-left p-6 rounded-[2rem] border transition-all shadow-sm group relative overflow-hidden ${
                      selectedBatch?._id === batch._id 
                        ? 'bg-[#0F2D4A] border-[#0F2D4A] text-white' 
                        : 'bg-white border-slate-100 text-[#0F2D4A] hover:border-blue-200'
                    }`}
                  >
                    <div className="flex items-center justify-between relative z-10">
                      <div>
                        <p className={`text-[10px] font-black uppercase tracking-widest mb-1 ${selectedBatch?._id === batch._id ? 'text-blue-400' : 'text-blue-600'}`}>
                          {batch.batchName}
                        </p>
                        <h3 className="text-lg font-black tracking-tight leading-tight">
                          {batch.missionNames?.[0] || 'Untitled Mission'}
                        </h3>
                        <p className={`text-[10px] font-bold mt-2 ${selectedBatch?._id === batch._id ? 'text-slate-400' : 'text-slate-400'}`}>
                          {batch.leadCount} Total Leads
                        </p>
                      </div>
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl transition-all ${
                        selectedBatch?._id === batch._id ? 'bg-white/10' : 'bg-slate-50'
                      }`}>
                         {batch.stats['Interested'] || 0}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Leads Work Queue */}
            <div className="col-span-12 lg:col-span-8 space-y-6">
               <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-600 text-sm">view_list</span>
                  <h4 className="text-[10px] font-black text-[#0F2D4A] uppercase tracking-[0.2em]">
                    {selectedBatch?.batchName || 'Work'} Queue
                  </h4>
                </div>
                <div className="flex gap-2">
                   {['New', 'Interested', 'Already has Website'].map(s => (
                     <span key={s} className="px-3 py-1 bg-white border border-slate-100 rounded-lg text-[9px] font-black text-slate-400 uppercase">
                       {s}: {leads.filter(l => l.status === s).length}
                     </span>
                   ))}
                </div>
              </div>

              <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden min-h-[600px]">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-100">
                    <tr>
                      <th className="px-8 py-5 font-black text-[10px] text-slate-400 uppercase tracking-widest">Business Detail</th>
                      <th className="px-8 py-5 font-black text-[10px] text-slate-400 uppercase tracking-widest">Contact Info</th>
                      <th className="px-8 py-5 font-black text-[10px] text-slate-400 uppercase tracking-widest text-center">Status</th>
                      <th className="px-8 py-5 font-black text-[10px] text-slate-400 uppercase tracking-widest text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {leadsLoading ? (
                      <tr>
                        <td colSpan="4" className="py-32 text-center">
                          <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Syncing queue leads...</p>
                        </td>
                      </tr>
                    ) : leads.length > 0 ? leads.map((lead, i) => (
                      <tr key={i} className="group hover:bg-slate-50/50 transition-colors">
                        <td className="px-8 py-6">
                          <p className="font-black text-[#0F2D4A] text-sm group-hover:text-blue-600 transition-colors">{lead.businessName}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">{lead.city} • {lead.category}</p>
                        </td>
                        <td className="px-8 py-6">
                          <p className="text-sm font-bold text-slate-600">{lead.phone || 'No Phone'}</p>
                          <p className="text-[10px] font-medium text-slate-400">{lead.address?.substring(0, 30)}...</p>
                        </td>
                        <td className="px-8 py-6 text-center">
                          <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider ${
                            lead.status === 'Interested' ? 'bg-green-50 text-green-600' : 
                            lead.status === 'Already has Website' ? 'bg-purple-50 text-purple-600' :
                            lead.status === 'Not Interested' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                          }`}>
                            {lead.status}
                          </span>
                        </td>
                        <td className="px-8 py-6 text-right">
                          <button 
                            onClick={() => { setActiveLead(lead); setNote(lead.notes || ''); }}
                            className="bg-slate-50 hover:bg-blue-600 hover:text-white text-[#0F2D4A] font-black text-[10px] px-4 py-2 rounded-xl transition-all uppercase tracking-widest shadow-sm"
                          >
                            Update Result
                          </button>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan="4" className="py-20 text-center opacity-30">
                          <span className="material-symbols-outlined text-6xl">upcoming</span>
                          <p className="font-black uppercase tracking-widest text-slate-400 mt-4">No leads in this batch</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>

        {/* Action Panel (Side Slide-over) */}
        {activeLead && (
          <div className="fixed inset-0 z-[100] overflow-hidden flex justify-end">
            <div 
              className="absolute inset-0 bg-[#0F2D4A]/40 backdrop-blur-sm animate-in fade-in duration-300"
              onClick={() => setActiveLead(null)}
            ></div>
            <div className="relative w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-100 animate-in slide-in-from-right duration-500 flex flex-col">
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                 <div>
                    <h3 className="text-xl font-black text-[#0F2D4A] tracking-tighter">Submit Response</h3>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-0.5">Recording interaction outcome</p>
                 </div>
                 <button 
                   onClick={() => setActiveLead(null)}
                   className="w-10 h-10 rounded-full bg-white text-slate-400 hover:text-slate-600 flex items-center justify-center shadow-sm border border-slate-100 transition-all"
                 >
                   <span className="material-symbols-outlined">close</span>
                 </button>
              </div>

              <div className="flex-1 p-8 space-y-8 overflow-y-auto">
                {/* Lead Context Card */}
                <div className="bg-blue-50/50 border border-blue-100 p-6 rounded-[2rem]">
                   <div className="flex items-center gap-4 mb-4">
                      <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-blue-600 font-black text-xl shadow-sm">
                         {activeLead.businessName?.[0]}
                      </div>
                      <div>
                         <h4 className="font-black text-[#0F2D4A] text-lg">{activeLead.businessName}</h4>
                         <p className="text-xs font-bold text-blue-600">{activeLead.phone}</p>
                      </div>
                   </div>
                   <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white p-3 rounded-2xl">
                         <p className="text-[8px] font-black text-slate-400 uppercase">Mission</p>
                         <p className="text-[10px] font-bold text-slate-600">{selectedBatch?.missionNames?.[0]}</p>
                      </div>
                      <div className="bg-white p-3 rounded-2xl">
                         <p className="text-[8px] font-black text-slate-400 uppercase">Location</p>
                         <p className="text-[10px] font-bold text-slate-600">{activeLead.city}</p>
                      </div>
                   </div>
                </div>

                {/* Outcome Form */}
                <div className="space-y-6">
                   <div className="space-y-3">
                      <label className="text-[10px] font-black text-[#0F2D4A] uppercase tracking-widest flex items-center gap-2">
                        <span className="material-symbols-outlined text-sm">chat</span>
                        Customer Feedback & Notes
                      </label>
                      <textarea 
                        className="w-full p-6 rounded-[2rem] border-2 border-slate-100 focus:border-blue-500 outline-none text-sm font-bold text-slate-600 bg-slate-50 focus:bg-white transition-all h-40 resize-none"
                        placeholder="Type detailed response here... (e.g. Needs callback, interested in trial, etc.)"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                   </div>

                   {/* Callback Scheduler */}
                   <div className="bg-orange-50/50 p-6 rounded-[2rem] border border-orange-100 space-y-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-orange-600 text-sm">event</span>
                        <h4 className="text-[10px] font-black text-orange-800 uppercase tracking-widest">Schedule Meeting / Callback</h4>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <input 
                          type="datetime-local"
                          className="col-span-2 p-4 rounded-xl border border-orange-200 outline-none text-xs font-bold text-slate-600"
                          value={reminderTime}
                          onChange={(e) => setReminderTime(e.target.value)}
                        />
                        <input 
                          type="text"
                          className="col-span-2 p-4 rounded-xl border border-orange-200 outline-none text-xs font-bold text-slate-600"
                          placeholder="Short reminder note (optional)"
                          value={reminderNote}
                          onChange={(e) => setReminderNote(e.target.value)}
                        />
                      </div>
                   </div>

                   <div className="space-y-4 pb-10">
                      <label className="text-[10px] font-black text-[#0F2D4A] uppercase tracking-widest">Select Interaction Result</label>
                      <div className="grid grid-cols-2 gap-4">
                         <button 
                           onClick={() => handleUpdateStatus(activeLead._id, 'Interested')}
                           disabled={updating}
                           className="p-6 rounded-[2rem] bg-green-50 border-2 border-transparent hover:border-green-500 transition-all group text-left"
                         >
                            <span className="material-symbols-outlined text-green-600 mb-2">check_circle</span>
                            <p className="font-black text-green-700">Interested</p>
                            <p className="text-[9px] font-bold text-green-600/60 uppercase">Positive Lead</p>
                         </button>
                         <button 
                           onClick={() => handleUpdateStatus(activeLead._id, 'Already has Website')}
                           disabled={updating}
                           className="p-6 rounded-[2rem] bg-purple-50 border-2 border-transparent hover:border-purple-500 transition-all group text-left"
                         >
                            <span className="material-symbols-outlined text-purple-600 mb-2">web</span>
                            <p className="font-black text-purple-700">Has Website</p>
                            <p className="text-[9px] font-bold text-purple-600/60 uppercase">Market Competitor</p>
                         </button>
                         <button 
                           onClick={() => handleUpdateStatus(activeLead._id, 'Not Interested')}
                           disabled={updating}
                           className="p-6 rounded-[2rem] bg-red-50 border-2 border-transparent hover:border-red-500 transition-all group text-left"
                         >
                            <span className="material-symbols-outlined text-red-600 mb-2">cancel</span>
                            <p className="font-black text-red-700">Not Interested</p>
                            <p className="text-[9px] font-bold text-red-600/60 uppercase">Rejected Lead</p>
                         </button>
                         <button 
                           onClick={() => handleUpdateStatus(activeLead._id, 'Follow-up')}
                           disabled={updating}
                           className="p-6 rounded-[2rem] bg-blue-50 border-2 border-transparent hover:border-blue-500 transition-all group text-left"
                         >
                            <span className="material-symbols-outlined text-blue-600 mb-2">schedule</span>
                            <p className="font-black text-blue-700">Follow-up</p>
                            <p className="text-[9px] font-bold text-blue-600/60 uppercase">Call Back Later</p>
                         </button>
                         <button 
                           onClick={() => handleUpdateStatus(activeLead._id, 'Rejected')}
                           disabled={updating}
                           className="p-6 rounded-[2rem] bg-slate-50 border-2 border-transparent hover:border-slate-400 transition-all group text-left"
                         >
                            <span className="material-symbols-outlined text-slate-400 mb-2">block</span>
                            <p className="font-black text-slate-700">Invalid / Junk</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Do Not Call</p>
                         </button>
                      </div>
                   </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
