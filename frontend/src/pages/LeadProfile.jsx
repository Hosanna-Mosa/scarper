import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import TopNavBar from '../components/TopNavBar.jsx';
import Sidebar from '../components/Sidebar.jsx';
import { leadsApi } from '../api';

export default function LeadProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lead, setLead] = useState(null);
  const [loading, setLoading] = useState(true);
  
  // CRM States
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [reminderNote, setReminderNote] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const res = await leadsApi.getLeadDetails(id);
        if (res.data.success) {
          const data = res.data.data;
          setLead(data);
          setStatus(data.status || 'New');
          setNotes(data.notes || '');
        }
      } catch (err) {
        console.error('Failed to fetch lead details:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleUpdateWork = async (e) => {
    if (e) e.preventDefault();
    setUpdating(true);
    try {
      const data = {
        status,
        notes,
        reminder: reminderTime ? { time: reminderTime, note: reminderNote } : null
      };
      const res = await leadsApi.updateWork(id, data);
      if (res.data.success) {
        alert('Work updated successfully!');
        if (reminderTime) {
          setReminderTime('');
          setReminderNote('');
        }
        // Refresh lead data
        const refresh = await leadsApi.getLeadDetails(id);
        if (refresh.data.success) setLead(refresh.data.data);
      }
    } catch (err) {
      alert('Failed to update: ' + (err.response?.data?.message || err.message));
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <span className="material-symbols-outlined animate-spin text-4xl text-blue-600">refresh</span>
          <p className="font-bold text-slate-500">Loading Lead Intelligence...</p>
        </div>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-[#0F2D4A]">Lead Not Found</h2>
          <button onClick={() => navigate('/leads')} className="mt-4 text-blue-600 font-bold hover:underline">Return to Queue</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNavBar activeTab="leads" />
      <div className="flex h-[calc(100vh-64px)] overflow-hidden">
        <Sidebar active="leads" />
        <main className="ml-64 flex-1 p-8 overflow-y-auto">
          {/* Breadcrumbs */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-slate-400 cursor-pointer hover:text-blue-600 transition-colors" onClick={() => navigate('/leads')}>
                Leads Queue
              </span>
              <span className="material-symbols-outlined text-xs text-slate-400">chevron_right</span>
              <span className="font-bold text-[#0F2D4A]">{lead.businessName}</span>
            </div>
            <button
              onClick={() => navigate('/leads')}
              className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
            >
              <span className="material-symbols-outlined text-sm">arrow_back</span> Back to Queue
            </button>
          </div>

          <div className="grid grid-cols-12 gap-8">
            {/* Left Column: Business Intelligence */}
            <div className="col-span-12 lg:col-span-7 flex flex-col gap-6">
              <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/40 border border-slate-100 p-8 flex items-start justify-between relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-bl-full -mr-10 -mt-10 opacity-50"></div>
                <div className="flex gap-8 relative z-10">
                  <div className="w-24 h-24 rounded-3xl bg-[#0F2D4A] flex items-center justify-center text-white text-4xl font-black shadow-2xl shadow-blue-900/20">
                    {lead.businessName?.[0].toUpperCase()}
                  </div>
                  <div className="space-y-2">
                    <h2 className="text-3xl font-black text-[#0F2D4A] tracking-tighter">{lead.businessName}</h2>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
                      <span className="flex items-center gap-1.5 text-blue-600">
                        <span className="material-symbols-outlined text-sm">location_on</span> {lead.city}
                      </span>
                      <span className="w-1.5 h-1.5 bg-slate-200 rounded-full"></span>
                      <span>{lead.category || 'General Business'}</span>
                      <span className="w-1.5 h-1.5 bg-slate-200 rounded-full"></span>
                      <span className="text-slate-400">Source: {lead.source}</span>
                    </div>
                  </div>
                </div>
                <div className="px-5 py-2 bg-blue-600 text-white rounded-xl text-[10px] font-black uppercase tracking-[0.2em] shadow-lg shadow-blue-200">
                  {lead.status || 'New'}
                </div>
              </div>

              {/* Active Reminder Alert */}
              {lead.reminders?.filter(r => !r.isCompleted).length > 0 && (
                <div className="bg-red-50 border-2 border-red-100 rounded-3xl p-6 flex items-center gap-6 animate-pulse">
                  <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-lg shadow-red-200">
                    <span className="material-symbols-outlined">notifications_active</span>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-red-600 uppercase tracking-widest">Active Follow-up Scheduled</p>
                    <p className="font-bold text-[#0F2D4A] mt-1">
                      Target Time: <span className="text-red-600">{new Date(lead.reminders.find(r => !r.isCompleted).time).toLocaleString()}</span>
                    </p>
                    <p className="text-xs font-medium text-slate-500 mt-0.5 italic">" {lead.reminders.find(r => !r.isCompleted).note} "</p>
                  </div>
                </div>
              )}

              {/* Status Update & Reminders */}
              <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 p-10">
                <h3 className="font-black text-[#0F2D4A] mb-8 flex items-center gap-3 uppercase tracking-widest text-sm">
                  <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <span className="material-symbols-outlined text-lg">edit_note</span>
                  </span>
                  Update Call Result
                </h3>
                
                <form onSubmit={handleUpdateWork} className="space-y-8">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Lead Status</label>
                      <select 
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none mt-2 transition-all font-bold text-[#0F2D4A] appearance-none"
                      >
                        <option value="New">New Lead</option>
                        <option value="Interested">Interested</option>
                        <option value="Follow-up">Follow-up Needed</option>
                        <option value="Remind Me">Schedule Reminder</option>
                        <option value="Call Back">Call Back Later</option>
                        <option value="Rejected">Not Interested</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Set Follow-up Time</label>
                      <input 
                        type="datetime-local" 
                        value={reminderTime}
                        onChange={(e) => setReminderTime(e.target.value)}
                        className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none mt-2 transition-all font-bold text-[#0F2D4A]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2">Conversation Notes</label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="w-full h-32 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none mt-2 transition-all font-bold text-[#0F2D4A] p-6 text-sm"
                      placeholder="What happened during the call?"
                    ></textarea>
                  </div>

                  <div className="flex justify-end">
                    <button 
                      type="submit"
                      disabled={updating}
                      className="bg-[#0F2D4A] text-white px-12 py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-2xl shadow-blue-200 hover:bg-slate-800 transition-all disabled:opacity-50"
                    >
                      {updating ? 'Saving Changes...' : 'Sync Call Intelligence'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Data Intelligence */}
              <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 overflow-hidden">
                <div className="px-10 py-6 border-b border-slate-50 bg-slate-50/30 flex justify-between items-center">
                  <h4 className="font-black text-[#0F2D4A] uppercase tracking-widest text-[10px]">Business DNA</h4>
                  <span className="text-[10px] font-bold text-slate-400">Scraped {new Date(lead.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="p-10 grid grid-cols-2 gap-x-12 gap-y-8">
                  {[
                    { label: 'Primary Contact', val: lead.phone || 'N/A', icon: 'call' },
                    { label: 'Official Website', val: lead.website || 'N/A', icon: 'language', link: lead.website },
                    { label: 'Market Category', val: lead.category || 'Lead', icon: 'category' },
                    { label: 'Location Hub', val: lead.city || 'N/A', icon: 'map' },
                  ].map((item, i) => (
                    <div key={i} className="space-y-2">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <span className="material-symbols-outlined text-[14px]">{item.icon}</span>
                        {item.label}
                      </p>
                      {item.link ? (
                        <a href={item.link} target="_blank" rel="noreferrer" className="text-sm font-black text-blue-600 hover:underline block truncate">{item.val}</a>
                      ) : (
                        <p className="text-sm font-black text-[#0F2D4A] truncate">{item.val}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column: Active Dialer */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-6">
              <div className="bg-[#0F2D4A] text-white rounded-[3rem] p-10 shadow-2xl shadow-blue-900/40 relative overflow-hidden sticky top-8">
                <div className="absolute top-0 right-0 w-40 h-40 bg-blue-600/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
                
                <h3 className="text-2xl font-black mb-10 flex items-center gap-3 tracking-tighter">
                  <span className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
                    <span className="material-symbols-outlined">call</span>
                  </span>
                  Active Dialer
                </h3>

                <div className="space-y-6">
                  <div className="p-6 rounded-3xl bg-white/5 border border-white/10 text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Click to Initiate Call</p>
                    <a 
                      href={`tel:${lead.phone}`}
                      className="text-3xl font-black text-white hover:text-blue-400 transition-colors tracking-tighter"
                    >
                      {lead.phone || 'No Number'}
                    </a>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Lead Trust</p>
                      <p className="text-2xl font-black text-blue-400">{lead.rating || 'N/A'}</p>
                    </div>
                    <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Reviews</p>
                      <p className="text-2xl font-black text-blue-400">{lead.reviewsCount || 0}</p>
                    </div>
                  </div>

                  <button className="w-full bg-blue-600 hover:bg-blue-500 text-white py-6 rounded-3xl font-black text-xs uppercase tracking-[0.3em] shadow-xl shadow-blue-900/50 transition-all flex items-center justify-center gap-3">
                    <span className="material-symbols-outlined text-lg">headset_mic</span> Start Call Session
                  </button>
                </div>
              </div>

              {/* Quick History */}
              <div className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 p-8">
                <h3 className="font-black text-[#0F2D4A] mb-6 flex items-center gap-2 uppercase tracking-widest text-[10px]">
                  <span className="material-symbols-outlined text-blue-600 text-lg">history</span> Interaction Timeline
                </h3>
                <div className="space-y-6">
                  {lead.reminders?.slice(-3).reverse().map((rem, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="w-1 h-12 bg-slate-100 rounded-full mt-1"></div>
                      <div>
                        <p className="text-xs font-black text-[#0F2D4A]">Reminder Set</p>
                        <p className="text-[10px] font-bold text-slate-400 mt-0.5">{new Date(rem.time).toLocaleString()} — {rem.note}</p>
                      </div>
                    </div>
                  ))}
                  <div className="flex gap-4">
                    <div className="w-1 h-12 bg-blue-100 rounded-full mt-1"></div>
                    <div>
                      <p className="text-xs font-black text-blue-600 tracking-tighter">Lead Captured via {lead.source}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-0.5">{new Date(lead.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
