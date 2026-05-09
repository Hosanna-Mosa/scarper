import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { leadsApi } from '../api';

export default function Sidebar({ active }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';
  const [unseenCount, setUnseenCount] = useState(0);

  useEffect(() => {
    fetchUnseenCount();
    const interval = setInterval(fetchUnseenCount, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchUnseenCount = async () => {
    try {
      const res = await leadsApi.getMyReminders();
      if (res.data.success) {
        setUnseenCount(res.data.unseenCount || 0);
      }
    } catch (err) {
      console.error('Failed to fetch unseen count:', err);
    }
  };

  const itemClass = (key) =>
    `flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all ${
      active === key
        ? 'bg-white text-[#0F2D4A] shadow-sm border-l-4 border-[#00C2FF]'
        : 'text-gray-500 hover:bg-gray-100 hover:translate-x-1'
    }`;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className={`fixed left-0 ${isAdmin ? 'top-16 h-[calc(100vh-64px)]' : 'top-0 h-screen'} w-64 bg-[#F4F6F9] border-r border-[#E2E8F0] p-4 flex flex-col z-40`}>
      <div className="mb-8 px-4 py-6 bg-[#0F2D4A] rounded-2xl shadow-xl shadow-blue-900/10 border border-white/10">
        <p className="text-lg font-black text-white tracking-tight">{isAdmin ? 'Enterprise Hub' : 'Agent Workplace'}</p>
        <p className="text-[9px] text-blue-300 font-bold uppercase tracking-[0.2em] mt-0.5">
          {isAdmin ? 'Harvest Control' : 'Telemarketing Unit'}
        </p>
      </div>
      
      <nav className="flex flex-col gap-1 flex-1">
        <Link to="/" className={itemClass('dashboard')}>
          <span className="material-symbols-outlined text-[20px]">
            {isAdmin ? 'dashboard' : 'bolt'}
          </span>
          <span className="font-['Plus_Jakarta_Sans'] text-[13px] font-bold">
            {isAdmin ? 'Dashboard' : 'My Workplace'}
          </span>
        </Link>

        {isAdmin && (
          <Link to="/leads" className={itemClass('leads')}>
            <span className="material-symbols-outlined text-[20px]">person_search</span>
            <span className="font-['Plus_Jakarta_Sans'] text-[13px] font-bold">Inventory Explorer</span>
          </Link>
        )}

        {isAdmin && (
          <Link to="/agents" className={itemClass('agents')}>
            <span className="material-symbols-outlined text-[20px]">group</span>
            <span className="font-['Plus_Jakarta_Sans'] text-[13px] font-bold">Team Management</span>
          </Link>
        )}

        <Link to="/history" className={itemClass('history')}>
          <span className="material-symbols-outlined text-[20px]">history</span>
          <span className="font-['Plus_Jakarta_Sans'] text-[13px] font-bold">
            {isAdmin ? 'System History' : 'My Call History'}
          </span>
        </Link>

        <Link to="/reminders" className={itemClass('reminders')}>
          <div className="relative">
            <span className="material-symbols-outlined text-[20px]">alarm</span>
            {unseenCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full border-2 border-white animate-bounce">
                {unseenCount}
              </span>
            )}
          </div>
          <span className="font-['Plus_Jakarta_Sans'] text-[13px] font-bold">Follow-ups</span>
        </Link>
      </nav>

      {/* User & Logout Section */}
      <div className="mt-auto border-t border-slate-200 pt-4 pb-2">
         <div className="px-4 mb-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active User</p>
            <p className="text-xs font-bold text-[#0F2D4A] truncate">{user?.email}</p>
         </div>
         <button 
           onClick={handleLogout}
           className="w-full flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl transition-all font-bold text-[13px]"
         >
           <span className="material-symbols-outlined text-[20px]">logout</span>
           Sign Out
         </button>
      </div>
    </aside>
  );
}
