import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  History, RotateCw, Trash2, Eye, Calendar, MapPin, 
  Database, CheckCircle2, AlertCircle 
} from 'lucide-react';
import useLeadDiscovery, { ScraperJob } from '../../../hooks/useLeadDiscovery';
import { useToast } from '../../../components/Toast';

const LeadDiscoveryHistory: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { fetchHistory, deleteJob, loading } = useLeadDiscovery();
  const [historyList, setHistoryList] = useState<ScraperJob[]>([]);

  const loadData = async () => {
    try {
      const data = await fetchHistory();
      setHistoryList(data || []);
    } catch (err) {
      toast('Failed to load scraper history logs.', 'error', 'Data Error');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this scrape job record and all its raw lead references?')) {
      try {
        await deleteJob(id);
        toast('Scrape job removed.', 'success', 'Job Deleted');
        loadData();
      } catch (err) {
        toast('Failed to delete job log.', 'error', 'Error');
      }
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <History size={20} className="text-primary" />
            Scrape History & Archives
          </h2>
          <p className="text-xs text-muted-foreground font-semibold">
            Track and review all previous Google Maps and JustDial scraper runs, parameters, and findings.
          </p>
        </div>
        <button 
          onClick={loadData}
          disabled={loading}
          className="p-2 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <RotateCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* History table */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm p-5 space-y-4">
        
        {loading && historyList.length === 0 ? (
          <div className="space-y-3 py-6">
            <div className="h-10 bg-muted/50 rounded animate-pulse" />
            <div className="h-10 bg-muted/50 rounded animate-pulse" />
            <div className="h-10 bg-muted/50 rounded animate-pulse" />
          </div>
        ) : historyList.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center space-y-2 border border-dashed border-card-border rounded-xl">
            <History size={32} className="text-muted-foreground" />
            <h4 className="text-xs font-bold text-foreground">No Scraping Logs Found</h4>
            <p className="text-[11px] text-muted-foreground max-w-sm">
              Your historical scraper executions will appear here once you launch a search.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-card-border rounded-xl">
            <table className="w-full text-xs text-left border-collapse text-muted-foreground font-semibold">
              <thead className="bg-muted/50 border-b border-card-border text-[10px] text-muted-foreground uppercase font-bold">
                <tr>
                  <th className="px-5 py-3">Scraped Date</th>
                  <th className="px-5 py-3">Mission Name</th>
                  <th className="px-5 py-3">Provider</th>
                  <th className="px-5 py-3">Keywords</th>
                  <th className="px-5 py-3">Location query</th>
                  <th className="px-5 py-3">Found Count</th>
                  <th className="px-5 py-3">Job Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border text-foreground">
                {historyList.map(job => (
                  <tr 
                    key={job._id || job.jobId}
                    onClick={() => navigate(`/lead-discovery/jobs/${job.jobId || job._id}`)}
                    className="hover:bg-muted/30 transition-colors cursor-pointer group"
                  >
                    {/* Date */}
                    <td className="px-5 py-3.5 whitespace-nowrap text-muted-foreground">
                      <span className="flex items-center gap-1.5 font-semibold text-[10px] uppercase">
                        <Calendar size={12} className="text-primary" />
                        {new Date(job.createdAt).toLocaleDateString(undefined, { 
                          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
                        })}
                      </span>
                    </td>
                    {/* Name */}
                    <td className="px-5 py-3.5 font-bold group-hover:text-primary transition-colors max-w-[180px] truncate">
                      {job.name}
                    </td>
                    {/* Provider */}
                    <td className="px-5 py-3.5">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Database size={11} />
                        {job.type === 'GoogleMaps' ? 'Google Maps' : 'JustDial'}
                      </span>
                    </td>
                    {/* Keywords */}
                    <td className="px-5 py-3.5 text-muted-foreground truncate max-w-[120px]">
                      {job.params?.keyword || job.params?.category || 'N/A'}
                    </td>
                    {/* Location */}
                    <td className="px-5 py-3.5">
                      <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                        <MapPin size={11} className="text-sky-500" />
                        {job.params?.city || 'India'}
                      </span>
                    </td>
                    {/* Count */}
                    <td className="px-5 py-3.5 font-bold text-foreground">
                      {job.resultCount || 0} businesses
                    </td>
                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        job.status === 'done' ? 'bg-status-interested/10 text-status-interested' :
                        job.status === 'error' ? 'bg-status-lost/10 text-status-lost' :
                        'bg-primary/10 text-primary'
                      }`}>
                        {job.status === 'done' ? <CheckCircle2 size={9} /> : <AlertCircle size={9} />}
                        {job.status.toUpperCase()}
                      </span>
                    </td>
                    {/* Actions */}
                    <td className="px-5 py-3.5 text-right font-bold" onClick={e => e.stopPropagation()}>
                      <div className="flex justify-end gap-3 text-[10px]">
                        <button
                          onClick={() => navigate(`/lead-discovery/jobs/${job.jobId || job._id}`)}
                          className="text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <Eye size={10} /> View
                        </button>
                        <button
                          onClick={e => handleDelete(e, job._id)}
                          className="text-status-lost hover:text-status-lost-hover hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <Trash2 size={10} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

    </div>
  );
};

export default LeadDiscoveryHistory;
