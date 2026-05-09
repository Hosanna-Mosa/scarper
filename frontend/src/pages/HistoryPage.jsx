import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TopNavBar from '../components/TopNavBar.jsx';
import Sidebar from '../components/Sidebar.jsx';
import { scraperApi, leadsApi } from '../api';
import { useAuth } from '../context/AuthContext';

export default function HistoryPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  
  const [jobs, setJobs] = useState([]);
  const [agentCalls, setAgentCalls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, secondary: 0, rate: 0 });

  const fetchData = async () => {
    setLoading(true);
    try {
      if (isAdmin) {
        const res = await scraperApi.getHistory();
        if (res.data.success) {
          const jobsData = res.data.data;
          setJobs(jobsData);
          const totalLeads = jobsData.reduce((acc, job) => acc + (job.resultCount || 0), 0);
          const successful = jobsData.filter(j => j.status === 'done' || j.status === 'completed').length;
          const rate = jobsData.length > 0 ? Math.round((successful / jobsData.length) * 100) : 0;
          setStats({ total: jobsData.length, secondary: totalLeads, rate });
        }
      } else {
        const res = await leadsApi.getLeads({ agentId: user.id });
        if (res.data.success) {
          const leads = res.data.data;
          // Filter: Agents only see leads they have actually contacted (status is not New)
          const contactedLeads = leads.filter(l => l.status !== 'New');
          setAgentCalls(contactedLeads);
          
          const interested = contactedLeads.filter(l => l.status === 'Interested').length;
          const rate = contactedLeads.length > 0 ? Math.round((interested / contactedLeads.length) * 100) : 0;
          setStats({ total: contactedLeads.length, secondary: interested, rate });
        }
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handleDeleteJob = async (e, jobId) => {
    e.stopPropagation();
    if (!isAdmin) return;
    if (window.confirm('Are you sure you want to delete this job and all its leads?')) {
      try {
        const res = await scraperApi.deleteJob(jobId);
        if (res.data.success) fetchData();
      } catch (err) {
        alert('Failed to delete job: ' + (err.response?.data?.error || err.message));
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar active="history" />
      <div className="flex-1 ml-64">
        {isAdmin && <TopNavBar activeTab="history" />}
        <main className={`p-8 ${!isAdmin ? 'pt-12' : ''}`}>
          <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-black text-[#0F2D4A] tracking-tight">
                {isAdmin ? 'Extraction Archive' : 'My Call History'}
              </h1>
              <p className="text-slate-500 font-medium mt-1">
                {isAdmin ? 'Review your past data harvesting missions.' : 'Track your past interactions and success rates.'}
              </p>
            </div>
            <button 
              onClick={fetchData}
              className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all flex items-center gap-2 shadow-sm"
            >
              <span className="material-symbols-outlined text-lg">refresh</span>
              Refresh Records
            </button>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">
                {isAdmin ? 'Total Extractions' : 'Total Contacts'}
              </p>
              <p className="text-4xl font-black text-[#0F2D4A]">{stats.total}</p>
            </div>
            <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">
                {isAdmin ? 'Leads Collected' : 'Interested Leads'}
              </p>
              <p className="text-4xl font-black text-blue-600">{stats.secondary.toLocaleString()}</p>
            </div>
            <div className="bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Success Rate</p>
              <p className="text-4xl font-black text-green-600">{stats.rate}%</p>
            </div>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="py-24 text-center">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Retrieving archive data...</p>
              </div>
            ) : isAdmin ? (
              // Admin View: Jobs
              jobs.map((job) => (
                <div key={job._id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between group">
                  <div className="flex items-center gap-6">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${job.type === 'GoogleMaps' ? 'bg-blue-50 text-blue-600' : 'bg-orange-50 text-orange-600'}`}>
                      <span className="material-symbols-outlined text-2xl">{job.type === 'GoogleMaps' ? 'public' : 'location_on'}</span>
                    </div>
                    <div>
                      <h3 className="font-black text-[#0F2D4A] text-lg group-hover:text-blue-600 transition-colors">{job.name || job.params?.business || 'Bulk Scrape'}</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{new Date(job.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-8">
                     <div className="text-right">
                        <p className="text-2xl font-black text-[#0F2D4A]">{job.resultCount || 0}</p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase">Leads</p>
                     </div>
                     <button onClick={(e) => handleDeleteJob(e, job._id)} className="w-10 h-10 rounded-xl bg-slate-50 text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center">
                        <span className="material-symbols-outlined text-xl">delete</span>
                     </button>
                  </div>
                </div>
              ))
            ) : (
              // Agent View: Call Logs
              agentCalls.map((lead, i) => (
                <div key={i} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-center justify-between">
                   <div className="flex items-center gap-5">
                      <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center font-black text-slate-400">
                         {lead.businessName?.[0]}
                      </div>
                      <div>
                         <p className="font-black text-[#0F2D4A]">{lead.businessName}</p>
                         <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{lead.city} • Last Action: {lead.status}</p>
                      </div>
                   </div>
                   <div className="text-right">
                      <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Contacted On</p>
                      <p className="text-xs font-bold text-[#0F2D4A]">{lead.lastCalledAt ? new Date(lead.lastCalledAt).toLocaleString() : 'N/A'}</p>
                   </div>
                </div>
              ))
            )}
            {!loading && (isAdmin ? jobs.length : agentCalls.length) === 0 && (
              <div className="py-20 text-center opacity-30">
                 <span className="material-symbols-outlined text-6xl">history</span>
                 <p className="font-black uppercase tracking-widest text-slate-400 mt-4">No history records found</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
