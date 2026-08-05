import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Compass, Search, History, AlertCircle, CheckCircle2, 
  Cpu, RotateCw, HelpCircle, BarChart3 
} from 'lucide-react';
import useLeadDiscovery, { ScraperJob } from '../../../hooks/useLeadDiscovery';
import { useToast } from '../../../components/Toast';
import useDashboard from '../../../hooks/useDashboard';

const LeadDiscoveryDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { fetchHistory, loading, deleteJob } = useLeadDiscovery();
  const { fetchDashboardData, data: dashboardData } = useDashboard();
  const [historyList, setHistoryList] = useState<ScraperJob[]>([]);

  const loadData = useCallback(async () => {
    try {
      fetchDashboardData();
      const res = await fetchHistory();
      if (res) {
        setHistoryList(res);
      }
    } catch (err) {
      toast('Failed to load discovery stats.', 'error', 'Error');
    }
  }, [fetchHistory, fetchDashboardData, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Compute metrics
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const todayJobs = historyList.filter(j => new Date(j.createdAt) >= startOfToday);
  const totalFound = historyList.reduce((acc, curr) => acc + (curr.resultCount || 0), 0);
  const runningJobs = historyList.filter(j => j.status === 'started' || j.status === 'running').length;
  const failedJobs = historyList.filter(j => j.status === 'error').length;
  
  const importedCount = dashboardData?.metrics?.totalLeads ?? 0;
  const duplicateSkipped = Math.max(0, totalFound - importedCount);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this scrape log?')) {
      try {
        await deleteJob(id);
        toast('Scrape job removed from history.', 'success', 'Job Deleted');
        loadData();
      } catch (err) {
        toast('Delete request failed.', 'error', 'Error');
      }
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* 1. Header with toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <Compass className="text-primary animate-pulse" size={22} />
            Lead Discovery Workspace
          </h2>
          <p className="text-xs text-muted-foreground font-semibold">
            Query local businesses, inspect contact entries, check duplicate constraints, and import leads into the CRM pipelines.
          </p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto text-xs">
          <button 
            onClick={() => navigate('/lead-discovery/search')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white font-bold rounded-lg transition-colors cursor-pointer shadow-sm shadow-primary/25"
          >
            <Search size={13} /> New Scrape Run
          </button>
          <button 
            onClick={() => navigate('/lead-discovery/history')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-4 py-2.5 border border-card-border bg-card hover:bg-muted font-bold rounded-lg transition-colors cursor-pointer"
          >
            <History size={13} /> View History
          </button>
          <button 
            onClick={loadData}
            disabled={loading}
            className="p-2 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <RotateCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* 2. KPI Cards Panel */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        
        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Searches Today</p>
          <h3 className="text-2xl font-extrabold text-foreground font-brand">{todayJobs.length}</h3>
          <span className="text-[9px] text-muted-foreground font-bold">Missions executed</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Leads Discovered</p>
          <h3 className="text-2xl font-extrabold text-foreground font-brand">{totalFound}</h3>
          <span className="text-[9px] text-primary font-bold">Raw business finds</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Imported Leads</p>
          <h3 className="text-2xl font-extrabold text-status-interested font-brand">{importedCount}</h3>
          <span className="text-[9px] text-status-interested font-bold">{(totalFound > 0 ? (importedCount/totalFound * 100) : 0).toFixed(0)}% CRM conversion</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Duplicates Skipped</p>
          <h3 className="text-2xl font-extrabold text-status-lost font-brand">{duplicateSkipped}</h3>
          <span className="text-[9px] text-muted-foreground font-bold">Contact conflicts avoided</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Running Jobs</p>
          <h3 className={`text-2xl font-extrabold font-brand ${runningJobs > 0 ? 'text-primary' : 'text-foreground'}`}>{runningJobs}</h3>
          <span className="text-[9px] text-muted-foreground font-bold">Active scrape sequences</span>
        </div>

        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Failed Jobs</p>
          <h3 className={`text-2xl font-extrabold font-brand ${failedJobs > 0 ? 'text-status-lost' : 'text-foreground'}`}>{failedJobs}</h3>
          <span className="text-[9px] text-muted-foreground font-bold">Errors registered</span>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 3. Recent Scrapes Table */}
        <div className="lg:col-span-2 bg-card border border-card-border rounded-xl shadow-sm p-5 space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <BarChart3 size={14} className="text-primary" />
            Recent Scraping Jobs
          </h3>

          {loading && historyList.length === 0 ? (
            <div className="space-y-3 pt-2">
              <div className="h-10 bg-muted/50 rounded-lg animate-pulse" />
              <div className="h-10 bg-muted/50 rounded-lg animate-pulse" />
              <div className="h-10 bg-muted/50 rounded-lg animate-pulse" />
            </div>
          ) : historyList.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center text-center space-y-2 border border-dashed border-card-border rounded-xl">
              <p className="text-xs text-muted-foreground">No scraping jobs have been run yet.</p>
              <button 
                onClick={() => navigate('/lead-discovery/search')}
                className="text-xs text-primary font-bold hover:underline cursor-pointer"
              >
                Start your first business search &rarr;
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-card-border text-muted-foreground uppercase font-bold text-[10px] bg-muted/20">
                    <th className="px-4 py-2.5">Mission Name</th>
                    <th className="px-4 py-2.5">Source</th>
                    <th className="px-4 py-2.5">Results</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border">
                  {historyList.slice(0, 5).map(job => (
                    <tr 
                      key={job._id || job.jobId}
                      onClick={() => navigate(`/lead-discovery/jobs/${job.jobId || job._id}`)}
                      className="hover:bg-muted/30 transition-colors cursor-pointer group"
                    >
                      <td className="px-4 py-3 font-bold text-foreground max-w-[200px] truncate">
                        {job.name}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground font-semibold">
                        {job.type === 'GoogleMaps' ? 'Google Maps' : 'JustDial'}
                      </td>
                      <td className="px-4 py-3 font-bold">
                        {job.resultCount || 0} found
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          job.status === 'done' ? 'bg-status-interested/10 text-status-interested' :
                          job.status === 'error' ? 'bg-status-lost/10 text-status-lost' :
                          'bg-primary/10 text-primary animate-pulse'
                        }`}>
                          {job.status === 'done' ? <CheckCircle2 size={10} /> : <AlertCircle size={10} />}
                          {job.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                        <button 
                          onClick={e => handleDelete(e, job._id)}
                          className="text-muted-foreground hover:text-status-lost font-bold hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 4. Scraper System Status Panel */}
        <div className="bg-card border border-card-border rounded-xl shadow-sm p-5 space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Cpu size={14} className="text-sky-500" />
            Scraper Engine Status
          </h3>

          <div className="space-y-4 pt-2">
            
            {/* Google Maps status */}
            <div className="border border-card-border p-4.5 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-foreground">Google Maps Scraper</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] bg-status-interested/10 text-status-interested font-bold">
                  <span className="w-1 h-1 rounded-full bg-status-interested animate-ping" />
                  IDLE
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground font-semibold">
                <div>Queue Size: <span className="text-foreground font-bold">0 jobs</span></div>
                <div>Avg Duration: <span className="text-foreground font-bold">2.4 min</span></div>
                <div className="col-span-2">Apify Key: <span className="text-primary font-bold">Active (Rotated)</span></div>
              </div>
            </div>

            {/* JustDial status */}
            <div className="border border-card-border p-4.5 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-foreground">JustDial Scraper</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] bg-status-interested/10 text-status-interested font-bold">
                  <span className="w-1 h-1 rounded-full bg-status-interested animate-ping" />
                  IDLE
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-muted-foreground font-semibold">
                <div>Queue Size: <span className="text-foreground font-bold">0 jobs</span></div>
                <div>Avg Duration: <span className="text-foreground font-bold">1.8 min</span></div>
                <div className="col-span-2">Crawler Status: <span className="text-foreground font-bold">Online</span></div>
              </div>
            </div>

            {/* Future Scrapers Placeholder */}
            <div className="border border-dashed border-card-border p-3.5 rounded-xl flex items-center justify-between text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5 font-bold">
                <HelpCircle size={14} />
                Expand Scrapers
              </div>
              <span className="text-[9px] font-bold bg-muted px-2 py-0.5 rounded">Future Sprints</span>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};

export default LeadDiscoveryDashboard;
