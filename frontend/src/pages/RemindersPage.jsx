import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import TopNavBar from '../components/TopNavBar.jsx';
import Sidebar from '../components/Sidebar.jsx';
import { leadsApi } from '../api';

export default function RemindersPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReminders = async () => {
    setLoading(true);
    try {
      const res = await leadsApi.getMyReminders();
      if (res.data.success) {
        setReminders(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch reminders:', err);
    } finally {
      setLoading(false);
    }
  };

  const markSeen = async () => {
    try {
      await leadsApi.markRemindersSeen();
    } catch (err) {
      console.error('Failed to mark reminders as seen:', err);
    }
  };

  useEffect(() => {
    fetchReminders();
    markSeen();
  }, []);

  const now = new Date();
  const overdueReminders = reminders.filter(r => new Date(r.time) < now);
  const upcomingReminders = reminders.filter(r => new Date(r.time) >= now);

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getUrgencyColor = (dateStr) => {
    const diff = new Date(dateStr) - now;
    const hours = diff / (1000 * 60 * 60);
    if (hours < 0) return 'border-l-red-500 bg-red-50/30';
    if (hours < 1) return 'border-l-orange-500 bg-orange-50/20';
    if (hours < 4) return 'border-l-yellow-500';
    return 'border-l-blue-500';
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar active="reminders" />
      <div className="flex-1 ml-64">
        {isAdmin && <TopNavBar activeTab="reminders" />}
        <main className={`p-8 ${!isAdmin ? 'pt-12' : ''}`}>
          <div className="flex items-end justify-between mb-12">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-4xl font-black text-[#0F2D4A] tracking-tighter">Task Center</h1>
                {reminders.length > 0 && (
                  <span className="px-3 py-1 bg-red-600 text-white text-[10px] font-black rounded-lg uppercase tracking-widest shadow-lg shadow-red-200 animate-pulse">
                    {reminders.length} Pending
                  </span>
                )}
              </div>
              <p className="text-slate-500 font-medium mt-2">Scheduled follow-ups and callback reminders for your assigned leads.</p>
            </div>
            <button 
              onClick={fetchReminders}
              className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
            >
              <span className="material-symbols-outlined text-lg">refresh</span> Sync Reminders
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 flex items-center gap-6 group hover:border-blue-200 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                <span className="material-symbols-outlined text-3xl text-blue-600">notifications_active</span>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Total Reminders</p>
                <p className="text-3xl font-black text-[#0F2D4A] mt-1">{reminders.length}</p>
              </div>
            </div>
            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 flex items-center gap-6 group hover:border-green-200 transition-all">
              <div className="w-16 h-16 rounded-2xl bg-green-50 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                <span className="material-symbols-outlined text-3xl text-green-600">upcoming</span>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Upcoming</p>
                <p className="text-3xl font-black text-green-600 mt-1">{upcomingReminders.length}</p>
              </div>
            </div>
            <div className={`bg-white p-8 rounded-[2.5rem] border shadow-xl shadow-slate-200/40 flex items-center gap-6 group transition-all ${overdueReminders.length > 0 ? 'border-red-200 bg-red-50/20' : 'border-slate-100 hover:border-red-200'}`}>
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-500 ${overdueReminders.length > 0 ? 'bg-red-100' : 'bg-red-50'}`}>
                <span className="material-symbols-outlined text-3xl text-red-600">alarm</span>
              </div>
              <div>
                <p className="text-[10px] font-black text-red-500 uppercase tracking-[0.2em]">Overdue</p>
                <p className="text-3xl font-black text-red-600 mt-1">{overdueReminders.length}</p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-24 text-center">
              <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-slate-400 font-black uppercase tracking-widest text-sm">Loading task queue...</p>
            </div>
          ) : reminders.length > 0 ? (
            <div className="space-y-10">
              {/* Overdue Section */}
              {overdueReminders.length > 0 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                    <h2 className="text-sm font-black text-red-600 uppercase tracking-[0.2em]">Overdue — Requires Immediate Action</h2>
                  </div>
                  <div className="space-y-4">
                    {overdueReminders.map((rem, i) => (
                      <div
                        key={`overdue-${i}`}
                        onClick={() => navigate(`/lead/${rem.leadId}`)}
                        className={`bg-white p-8 rounded-[2rem] border-l-4 border border-slate-100 shadow-xl shadow-red-100/30 hover:shadow-red-200/50 hover:border-red-200 transition-all cursor-pointer group flex items-center justify-between gap-6 ${rem.isPriority ? 'border-l-green-500 bg-green-50/20' : getUrgencyColor(rem.time)}`}
                      >
                        <div className="flex items-center gap-6">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 ${rem.isPriority ? 'bg-green-100 text-green-600' : 'bg-red-50 text-red-600'}`}>
                            <span className="material-symbols-outlined text-2xl">{rem.isPriority ? 'verified' : 'priority_high'}</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                               <h3 className="font-black text-[#0F2D4A] text-lg group-hover:text-red-600 transition-colors tracking-tight">{rem.businessName}</h3>
                               {rem.isPriority && (
                                 <span className="px-2 py-0.5 bg-green-600 text-white text-[8px] font-black rounded-md uppercase tracking-widest shadow-lg shadow-green-200">Priority Meeting</span>
                               )}
                            </div>
                            <div className="flex items-center gap-4 mt-1.5">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                <span className="material-symbols-outlined text-[12px]">call</span> {rem.phone || 'No phone'}
                              </span>
                              <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                              <span className="text-[10px] font-black text-red-500 uppercase tracking-widest flex items-center gap-1">
                                <span className="material-symbols-outlined text-[12px]">schedule</span> Was due {formatTime(rem.time)} · {formatDate(rem.time)}
                              </span>
                            </div>
                            {rem.note && (
                              <p className="text-xs font-bold text-slate-500 mt-2 bg-slate-50 px-3 py-1.5 rounded-lg inline-block">💬 {rem.note}</p>
                            )}
                          </div>
                        </div>
                        <button className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg transition-all ${rem.isPriority ? 'bg-green-600 text-white shadow-green-200 hover:bg-green-700' : 'bg-red-600 text-white shadow-red-200 hover:bg-red-700'}`}>
                          {rem.isPriority ? 'Schedule Call' : 'Call Now'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Upcoming Section */}
              {upcomingReminders.length > 0 && (
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                    <h2 className="text-sm font-black text-[#0F2D4A] uppercase tracking-[0.2em]">Upcoming Callbacks</h2>
                  </div>
                  <div className="space-y-4">
                    {upcomingReminders.map((rem, i) => (
                      <div
                        key={`upcoming-${i}`}
                        onClick={() => navigate(`/lead/${rem.leadId}`)}
                        className={`bg-white p-8 rounded-[2rem] border-l-4 border border-slate-100 shadow-xl shadow-slate-200/20 hover:shadow-blue-200/40 hover:border-blue-200 transition-all cursor-pointer group flex items-center justify-between gap-6 ${rem.isPriority ? 'border-l-green-500 bg-green-50/20' : getUrgencyColor(rem.time)}`}
                      >
                        <div className="flex items-center gap-6">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 ${rem.isPriority ? 'bg-green-100 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
                            <span className="material-symbols-outlined text-2xl">{rem.isPriority ? 'star' : 'alarm'}</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                               <h3 className="font-black text-[#0F2D4A] text-lg group-hover:text-blue-600 transition-colors tracking-tight">{rem.businessName}</h3>
                               {rem.isPriority && (
                                 <span className="px-2 py-0.5 bg-green-600 text-white text-[8px] font-black rounded-md uppercase tracking-widest shadow-lg shadow-green-200">Interest Priority</span>
                               )}
                            </div>
                            <div className="flex items-center gap-4 mt-1.5">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                <span className="material-symbols-outlined text-[12px]">call</span> {rem.phone || 'No phone'}
                              </span>
                              <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                              <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-1">
                                <span className="material-symbols-outlined text-[12px]">schedule</span> {formatTime(rem.time)} · {formatDate(rem.time)}
                              </span>
                            </div>
                            {rem.note && (
                              <p className="text-xs font-bold text-slate-500 mt-2 bg-slate-50 px-3 py-1.5 rounded-lg inline-block">💬 {rem.note}</p>
                            )}
                          </div>
                        </div>
                        <button className={`px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg transition-all ${rem.isPriority ? 'bg-green-600 text-white shadow-green-200 hover:bg-green-700' : 'bg-[#0F2D4A] text-white shadow-blue-200 hover:bg-slate-800'}`}>
                           {rem.isPriority ? 'Schedule Now' : 'Open Lead'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white py-32 rounded-[3rem] border-2 border-dashed border-slate-200 text-center shadow-inner">
              <span className="material-symbols-outlined text-7xl text-slate-200 mb-6">notifications_off</span>
              <p className="text-slate-400 font-black text-xl uppercase tracking-widest">No Pending Reminders</p>
              <p className="text-slate-300 text-sm mt-2 max-w-sm mx-auto">When you set follow-up reminders on lead profiles, they'll appear here in real-time.</p>
              <button
                onClick={() => navigate('/leads')}
                className="mt-8 px-8 py-4 bg-[#0F2D4A] text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-200"
              >
                Browse Leads
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
