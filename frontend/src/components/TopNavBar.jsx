import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { leadsApi } from '../api';

export default function TopNavBar({ activeTab }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [reminders, setReminders] = useState([]);
  const [unseenCount, setUnseenCount] = useState(0);
  const [showReminders, setShowReminders] = useState(false);

  const fetchReminders = async () => {
    try {
      const res = await leadsApi.getMyReminders();
      if (res.data.success) {
        setReminders(res.data.data);
        setUnseenCount(res.data.unseenCount || 0);
      }
    } catch (err) {
      console.error('Failed to fetch reminders:', err);
    }
  };

  useEffect(() => {
    if (user) {
      fetchReminders();
      const interval = setInterval(fetchReminders, 30000); // Check every 30s
      return () => clearInterval(interval);
    }
  }, [user]);

  const tabClass = (key) =>
    `font-display-md text-sm font-medium pb-1 ${
      activeTab === key
        ? 'text-[#0F2D4A] border-b-2 border-[#0F2D4A]'
        : 'text-slate-500 hover:text-[#0F2D4A]'
    }`;

  if (user?.role === 'agent') return null;

  return (
    <nav className="sticky top-0 z-50 flex items-center justify-between px-6 py-3 w-full bg-white border-b border-slate-200 shadow-sm">
      <div className="flex items-center gap-8">
        <span
          className="text-xl font-bold text-[#0F2D4A] font-display-md cursor-pointer"
          onClick={() => navigate('/dashboard')}
        >
          LeadHarvest
        </span>
        <div className="hidden md:flex items-center gap-6">
          <Link to="/dashboard" className={tabClass('scraper')}>Scraper</Link>
          <Link to="/leads" className={tabClass('leads')}>Leads</Link>
          {user?.role === 'admin' && (
            <Link to="/agents" className={tabClass('agents')}>Agents</Link>
          )}
          <Link to="/history" className={tabClass('history')}>History</Link>
          <Link to="/reminders" className={tabClass('reminders')}>Reminders</Link>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 relative">
          <button 
            onClick={() => setShowReminders(!showReminders)}
            className={`p-2 rounded-lg transition-all relative ${showReminders ? 'bg-blue-50 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <span className="material-symbols-outlined">notifications</span>
            {unseenCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white animate-bounce">
                {unseenCount}
              </span>
            )}
          </button>

          {showReminders && (
            <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden z-[100] animate-in slide-in-from-top-2 fade-in duration-200">
              <div className="p-5 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                <h4 className="font-black text-[#0F2D4A] uppercase tracking-widest text-[10px]">Upcoming Reminders</h4>
                <span className="text-[10px] font-bold text-blue-600">{reminders.length} Due</span>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {reminders.length > 0 ? reminders.map((rem, i) => (
                  <div 
                    key={i} 
                    className="p-4 border-b border-slate-50 hover:bg-slate-50 cursor-pointer transition-colors"
                    onClick={() => {
                      navigate(`/lead/${rem.leadId}`);
                      setShowReminders(false);
                    }}
                  >
                    <p className="font-black text-[#0F2D4A] text-sm leading-tight">{rem.businessName}</p>
                    <p className="text-[10px] font-bold text-slate-500 mt-1 uppercase tracking-tighter flex items-center gap-1">
                      <span className="material-symbols-outlined text-[12px]">schedule</span>
                      {new Date(rem.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} — {rem.note}
                    </p>
                  </div>
                )) : (
                  <div className="p-10 text-center text-slate-300">
                    <span className="material-symbols-outlined text-4xl">notifications_off</span>
                    <p className="text-[10px] font-black uppercase tracking-widest mt-2">All caught up!</p>
                  </div>
                )}
              </div>
              {reminders.length > 0 && (
                <button 
                  onClick={() => { navigate('/reminders'); setShowReminders(false); }}
                  className="w-full py-3 bg-white text-blue-600 font-black text-[10px] uppercase tracking-widest hover:bg-blue-50 transition-colors"
                >
                  View All Reminders
                </button>
              )}
            </div>
          )}

          <button 
            onClick={logout}
            className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
            title="Logout"
          >
            <span className="material-symbols-outlined">logout</span>
          </button>
        </div>
        <div className="h-8 w-px bg-slate-200 mx-2"></div>
        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <p className="text-xs font-bold text-[#0F2D4A] truncate max-w-[120px]">{user?.email}</p>
            <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">{user?.role}</p>
          </div>
          <div className="w-9 h-9 rounded-2xl bg-[#0F2D4A] flex items-center justify-center text-white font-black shadow-lg shadow-blue-200">
            {user?.email?.[0].toUpperCase()}
          </div>
        </div>
      </div>
    </nav>
  );
}
