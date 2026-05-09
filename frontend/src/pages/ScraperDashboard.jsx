import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import TopNavBar from '../components/TopNavBar.jsx';
import { scraperApi, leadsApi, apiKeyApi } from '../api';

const SOURCE_BADGE = {
  GoogleMaps: 'bg-blue-100 text-blue-700',
  JustDial: 'bg-orange-100 text-orange-700',
};

export default function ScraperDashboard() {
  const navigate = useNavigate();
  
  // Form State
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [missionName, setMissionName] = useState('');
  const [source, setSource] = useState('GoogleMaps'); // 'GoogleMaps' or 'JustDial'
  const [maxResults, setMaxResults] = useState(500);
  const [websiteFilter, setWebsiteFilter] = useState('all'); // 'all', 'with', 'without'
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [newKey, setNewKey] = useState('');
  
  // Job State
  const [activeJob, setActiveJob] = useState(null);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [recentLeads, setRecentLeads] = useState([]);

  useEffect(() => {
    fetchRecentLeads();
  }, []);

  const fetchRecentLeads = async () => {
    try {
      const res = await leadsApi.getLeads({ limit: 10, sort: '-createdAt' });
      if (res.data.success) {
        setRecentLeads(res.data.data.slice(0, 10));
      }
    } catch (err) {
      console.error('Failed to fetch recent leads:', err);
    }
  };

  // Stats State (Mocked or from API)
  const [stats, setStats] = useState([
    { label: 'Total Results', val: '0', icon: 'analytics', color: 'text-primary', border: '' },
    { label: 'Google Results', val: '0', icon: 'public', color: 'text-blue-600', border: 'border-l-4 border-l-blue-600' },
    { label: 'JustDial Results', val: '0', icon: 'location_on', color: 'text-orange-500', border: 'border-l-4 border-l-orange-500' },
  ]);

  // Handle Scraper Trigger
  const handleRunScraper = async () => {
    if (!category || !city) return alert('Please enter both category and city');
    
    setLoading(true);
    setShowApiKeyInput(false);
    try {
      let res;
      const categories = category.split(',').map(c => c.trim()).filter(c => c);
      
      if (source === 'GoogleMaps') {
        res = await scraperApi.startGoogleMaps({ 
          name: missionName,
          business: category, 
          city, 
          max_places: parseInt(maxResults) || 500,
          website_filter: websiteFilter
        });
      } else {
        // JustDial now takes 'categories' as an array
        res = await scraperApi.startJustDial({ 
          name: missionName,
          categories, 
          city, 
          max_results: parseInt(maxResults) || 500 
        });
      }

      if (res.data.success) {
        setActiveJob({ id: res.data.data.job_id, source, name: missionName });
        setStatus({ progress: 0, status: 'started' });
        setMissionName('');
      }
    } catch (err) {
      console.error('Scraper failed:', err);
      const errorMsg = err.response?.data?.error || err.message;
      
      if (errorMsg.includes('LIMIT_EXCEEDED')) {
        setShowApiKeyInput(true);
      } else {
        alert('Failed to start scraper. Check if backend and scraper APIs are running.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddKey = async () => {
    if (!newKey) return;
    try {
      const res = await apiKeyApi.addKey({ key: newKey, label: `Admin added ${new Date().toLocaleDateString()}` });
      if (res.data.success) {
        alert('New API key added successfully! You can try running the scraper again.');
        setShowApiKeyInput(false);
        setNewKey('');
      }
    } catch (err) {
      alert('Failed to add API key: ' + (err.response?.data?.error || err.message));
    }
  };

  // Poll Status
  useEffect(() => {
    let interval;
    if (activeJob) {
      interval = setInterval(async () => {
        try {
          const res = activeJob.source === 'GoogleMaps' 
            ? await scraperApi.getGoogleStatus(activeJob.id)
            : await scraperApi.getJustDialStatus(activeJob.id);
            
          if (res.data.success) {
            const currentStatus = res.data.data;
            setStatus(currentStatus);
            
            if (currentStatus.status === 'done') {
              clearInterval(interval);
              fetchResults(activeJob.id, activeJob.source);
            } else if (currentStatus.status.startsWith('failed')) {
              clearInterval(interval);
              if (currentStatus.status.includes('exceed your remaining usage') || currentStatus.status.includes('limit')) {
                setShowApiKeyInput(true);
              } else {
                alert('Scraper Task Failed: ' + currentStatus.status);
              }
            }
          }
        } catch (err) {
          console.error('Status poll failed:', err);
          clearInterval(interval);
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [activeJob]);

  const fetchResults = async (jobId, jobSource) => {
    try {
      const res = jobSource === 'GoogleMaps'
        ? await scraperApi.getGoogleResults(jobId)
        : await scraperApi.getJustDialResults(jobId);
      
      if (res.data.success) {
        setRecentLeads(res.data.data.data.slice(0, 10)); // Top 10 results
      }
    } catch (err) {
      console.error('Result fetch failed:', err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <TopNavBar activeTab="scraper" />
      <main className="max-w-[1440px] mx-auto p-container-padding space-y-card-gap">
        
        {/* Scraper Control Section */}
        <section className="bg-white rounded-xl p-8 shadow-sm border border-slate-200">
          <div className="flex flex-col gap-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-[#0F2D4A]">Scrape New Leads</h1>
                <p className="text-slate-500 font-medium">Target businesses across multiple directories in real-time.</p>
              </div>
              
              {/* Source Selection */}
              <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
                <button 
                  onClick={() => setSource('GoogleMaps')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${source === 'GoogleMaps' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500'}`}
                >
                  <span className="material-symbols-outlined text-sm">public</span> Google Maps
                </button>
                {/* 
                <button 
                  onClick={() => setSource('JustDial')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${source === 'JustDial' ? 'bg-white text-orange-600 shadow-sm' : 'text-slate-500'}`}
                >
                  <span className="material-symbols-outlined text-sm">location_on</span> JustDial
                </button>
                */}
              </div>
            </div>

            {showApiKeyInput && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-red-600 mt-1">warning</span>
                  <div>
                    <h4 className="font-bold text-red-800">Usage Limit Exceeded</h4>
                    <p className="text-sm text-red-700">All available Apify API keys have reached their usage limits. Please add a new API key to continue scraping.</p>
                  </div>
                </div>
                <div className="flex flex-col md:flex-row gap-3 mt-4">
                  <div className="flex-1 relative">
                    <label className="absolute -top-2.5 left-3 bg-red-50 px-1 text-[10px] text-red-400 font-bold uppercase tracking-wider">New Apify API Token</label>
                    <input 
                      type="text" 
                      value={newKey}
                      onChange={(e) => setNewKey(e.target.value)}
                      placeholder="apify_api_..."
                      className="w-full px-4 py-3 rounded-lg border border-red-200 focus:ring-2 focus:ring-red-600 outline-none text-sm font-medium bg-white"
                    />
                  </div>
                  <button 
                    onClick={handleAddKey}
                    className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg transition-all flex items-center gap-2 whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-sm">add</span> Add New Key
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-12 relative mb-2">
                <label className="absolute -top-2.5 left-3 bg-white px-1 text-[10px] text-blue-600 font-black uppercase tracking-[0.2em]">Identify This Mission</label>
                <input
                  className="w-full px-6 py-4 rounded-2xl border-2 border-slate-100 focus:border-blue-500 focus:bg-white outline-none font-bold text-[#0F2D4A] bg-slate-50/50 transition-all"
                  placeholder="e.g. Interior Designers Bulk Scrape - Mumbai"
                  type="text"
                  value={missionName}
                  onChange={(e) => setMissionName(e.target.value)}
                />
              </div>
              <div className="md:col-span-4 relative">
                <label className="absolute -top-2.5 left-3 bg-white px-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider">Category / Business Type</label>
                <input
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0F2D4A] outline-none font-medium"
                  placeholder="e.g. Interior Designers"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
              <div className="md:col-span-3 relative">
                <label className="absolute -top-2.5 left-3 bg-white px-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider">City / Location</label>
                <input
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0F2D4A] outline-none font-medium"
                  placeholder="e.g. Mumbai"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>
              <div className="md:col-span-2 relative">
                <label className="absolute -top-2.5 left-3 bg-white px-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider">Website Filter</label>
                <select
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0F2D4A] outline-none font-medium appearance-none bg-white"
                  value={websiteFilter}
                  onChange={(e) => setWebsiteFilter(e.target.value)}
                >
                  <option value="all">All Leads</option>
                  <option value="without">No Website Only</option>
                  <option value="with">With Website Only</option>
                </select>
              </div>
              <div className="md:col-span-2 relative">
                <label className="absolute -top-2.5 left-3 bg-white px-1 text-[10px] text-slate-400 font-bold uppercase tracking-wider">Max Results</label>
                <input
                  className="w-full px-4 py-3.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-[#0F2D4A] outline-none font-medium"
                  type="number"
                  value={maxResults}
                  onChange={(e) => setMaxResults(e.target.value)}
                />
              </div>
              <div className="md:col-span-3">
                <button 
                  disabled={loading || (activeJob && status?.status !== 'done')}
                  onClick={handleRunScraper}
                  className="w-full h-full bg-[#0F2D4A] hover:bg-[#1a3d5f] text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg disabled:opacity-50 py-4 md:py-0"
                >
                  {loading ? (
                    <span className="material-symbols-outlined animate-spin">refresh</span>
                  ) : (
                    <span className="material-symbols-outlined">rocket_launch</span>
                  )}
                  {loading ? 'Initializing...' : 'Run Scraper'}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Active Task Section */}
        {activeJob && status?.status !== 'done' && (
          <section className="bg-white p-6 rounded-xl border border-blue-100 shadow-sm overflow-hidden bg-gradient-to-r from-blue-50/30 to-transparent">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-600 animate-spin">refresh</span>
                <h3 className="font-bold text-[#0F2D4A] flex items-center gap-2">
                  Active Mission: <span className="text-blue-600">{activeJob.name || activeJob.id}</span>
                </h3>
              </div>
              <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">{activeJob.source}</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-600">"{category}" in {city}</span>
                <span className="font-data-mono text-blue-600">{status?.progress || 0}% Complete</span>
              </div>
              <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                <div 
                  className="bg-blue-600 h-full transition-all duration-500 rounded-full shadow-[0_0_10px_rgba(37,99,235,0.4)]" 
                  style={{ width: `${status?.progress || 0}%` }}
                ></div>
              </div>
            </div>
          </section>
        )}

        {/* Stats Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-card-gap">
          {stats.map((stat, i) => (
            <div key={i} className={`bg-white p-6 rounded-xl border border-slate-200 shadow-sm ${stat.border}`}>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</span>
                <span className={`material-symbols-outlined ${stat.color}`}>{stat.icon}</span>
              </div>
              <p className="text-3xl font-bold text-[#0F2D4A] font-data-mono">{stat.val}</p>
            </div>
          ))}
        </section>

        {/* Results Table */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <h3 className="font-bold text-[#0F2D4A]">Recently Scraped Leads</h3>
            {activeJob && status?.status === 'done' && (
              <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded-full uppercase tracking-tighter border border-green-100">
                Job Completed Successfully
              </span>
            )}
          </div>
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 font-bold text-[10px] text-slate-400 uppercase tracking-widest">Business Name</th>
                <th className="px-6 py-4 font-bold text-[10px] text-slate-400 uppercase tracking-widest">Location</th>
                <th className="px-6 py-4 font-bold text-[10px] text-slate-400 uppercase tracking-widest">Category</th>
                <th className="px-6 py-4 font-bold text-[10px] text-slate-400 uppercase tracking-widest text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recentLeads.length > 0 ? recentLeads.map((row, i) => (
                <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-bold text-[#0F2D4A]">{row.title || row.businessName || 'Untitled'}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{activeJob?.source || 'Source'}</p>
                      {row.website ? (
                        <span className="text-[9px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[10px]">public</span> HAS WEB
                        </span>
                      ) : (
                        <span className="text-[9px] font-black text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded border border-orange-100 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[10px]">no_accounts</span> NO WEB
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">{row.city || city}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">{row.categoryName || row.category || category}</td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => navigate('/leads')}
                      className="text-blue-600 hover:text-blue-800 font-bold text-xs uppercase tracking-wider"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="4" className="px-6 py-12 text-center text-slate-400 font-medium">
                    No active leads found. Enter a category and city to start scraping.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
