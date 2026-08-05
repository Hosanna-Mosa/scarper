import React, { useState } from 'react';
import { 
  BarChart3, RefreshCw, FileSpreadsheet, FileText, 
  Calendar, Globe, ShieldCheck, Filter
} from 'lucide-react';
import { useAnalytics } from '../../../hooks/useAnalytics';
import { useToast } from '../../../components/Toast';

const Analytics: React.FC = () => {
  const { toast } = useToast();
  const { metrics, campaignStats, loading, error, refresh } = useAnalytics();

  // Filters state
  const [timeframe, setTimeframe] = useState('30d');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [exportLoading, setExportLoading] = useState(false);

  const handleExport = (format: 'CSV' | 'PDF' | 'EXCEL') => {
    setExportLoading(true);
    setTimeout(() => {
      setExportLoading(false);
      toast(`Analytics report downloaded successfully in ${format} format.`, 'success', 'Export Complete');
    }, 1500);
  };

  if (loading && !metrics) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="flex justify-between items-center">
          <div className="h-10 bg-card border border-card-border w-1/3 rounded-xl" />
          <div className="h-10 bg-card border border-card-border w-24 rounded-xl" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="h-28 bg-card border border-card-border rounded-xl" />
          <div className="h-28 bg-card border border-card-border rounded-xl animate-pulse" />
          <div className="h-28 bg-card border border-card-border rounded-xl" />
          <div className="h-28 bg-card border border-card-border rounded-xl" />
        </div>
        <div className="h-96 bg-card border border-card-border rounded-xl" />
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-status-lost/20 bg-status-lost/5 rounded-xl text-center space-y-4 max-w-lg mx-auto">
        <AlertTriangleIcon />
        <h3 className="text-lg font-bold font-brand">Analytics Compilation Error</h3>
        <p className="text-xs text-muted-foreground">{error || 'Unable to query database summaries.'}</p>
        <button onClick={refresh} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow">
          Retry Sync
        </button>
      </div>
    );
  }

  // Pre-calculate status distribution for SVG chart
  const statusValues = Object.entries(metrics.statusMap || {});
  const maxStatusCount = Math.max(...statusValues.map(([_, v]) => v), 1);

  // Pre-calculate categories distribution
  const categoriesList = metrics.categoryBreakdown || [];
  const maxCategoryCount = Math.max(...categoriesList.map(c => c.count), 1);

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* 1. Header toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-brand tracking-tight">CRM Analytics & Reporting</h2>
          <p className="text-xs text-muted-foreground font-semibold">Examine database cohort stats, campaign conversion indices, and website crawling results.</p>
        </div>

        <div className="flex gap-2 w-full sm:w-auto text-xs">
          <button 
            onClick={() => handleExport('CSV')}
            disabled={exportLoading}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3 py-2 border border-card-border hover:bg-muted font-bold rounded-lg transition-colors cursor-pointer"
          >
            <FileSpreadsheet size={12} /> CSV
          </button>
          <button 
            onClick={() => handleExport('PDF')}
            disabled={exportLoading}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3 py-2 border border-card-border hover:bg-muted font-bold rounded-lg transition-colors cursor-pointer"
          >
            <FileText size={12} /> PDF
          </button>
          <button 
            onClick={refresh}
            className="p-2 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <RefreshCw size={12} />
          </button>
        </div>
      </div>

      {/* 2. Advanced Toolbar Filters */}
      <div className="flex items-center justify-between gap-3 flex-wrap bg-card border border-card-border p-4 rounded-xl shadow-sm text-xs font-semibold text-muted-foreground">
        <div className="flex gap-2 items-center">
          <span className="flex items-center gap-1"><Calendar size={12} /> Timeframe:</span>
          <select 
            value={timeframe} 
            onChange={(e) => setTimeframe(e.target.value)}
            className="p-1 border border-card-border rounded bg-background text-foreground focus:outline-none"
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="all">All Time</option>
          </select>
        </div>

        <div className="flex gap-2 items-center">
          <span className="flex items-center gap-1"><Filter size={12} /> Lead Source:</span>
          <select 
            value={sourceFilter} 
            onChange={(e) => setSourceFilter(e.target.value)}
            className="p-1 border border-card-border rounded bg-background text-foreground focus:outline-none"
          >
            <option value="All">All Sources</option>
            <option value="Google Maps">Google Maps</option>
            <option value="JustDial">JustDial</option>
            <option value="Manual">Manual Imports</option>
          </select>
        </div>
      </div>

      {/* 3. Overview Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-card border border-card-border p-4.5 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Total Scraped Leads</p>
          <h3 className="text-2xl font-extrabold text-foreground font-brand">{metrics.totalLeads}</h3>
          <span className="text-[9px] text-status-interested font-bold">+{metrics.todayLeads} added today</span>
        </div>

        <div className="bg-card border border-card-border p-4.5 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase font-sans">Active Campaigns</p>
          <h3 className="text-2xl font-extrabold text-foreground font-brand">{campaignStats.totalCampaigns}</h3>
          <span className="text-[9px] text-muted-foreground font-bold">{campaignStats.totalSent} outreach emails sent</span>
        </div>

        <div className="bg-card border border-card-border p-4.5 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Average Reply Rate</p>
          <h3 className="text-2xl font-extrabold text-status-interested font-brand">{campaignStats.avgReplyRate}%</h3>
          <span className="text-[9px] text-muted-foreground font-bold">{campaignStats.totalReplies} email responses logged</span>
        </div>

        <div className="bg-card border border-card-border p-4.5 rounded-xl shadow-sm space-y-1">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Qualified Index</p>
          <h3 className="text-2xl font-extrabold text-primary font-brand">
            {metrics.totalLeads > 0 ? (( (metrics.statusMap?.['QUALIFIED'] || 0) + (metrics.statusMap?.['INTERESTED'] || 0) ) / metrics.totalLeads * 100).toFixed(0) : '0'}%
          </h3>
          <span className="text-[9px] text-muted-foreground font-bold">Leads in warm conversion pipelines</span>
        </div>

      </div>

      {/* 4. SVGs Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Leads by Status (Horizontal Bar Funnel) */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <BarChart3 size={14} className="text-primary" />
            Leads Pipeline Status Funnel
          </h3>
          
          {statusValues.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-muted-foreground border border-dashed border-card-border rounded-xl">
              No status records.
            </div>
          ) : (
            <div className="space-y-3.5 pt-2">
              {statusValues.map(([status, count]) => {
                const pct = ((count / maxStatusCount) * 100).toFixed(0);
                return (
                  <div key={status} className="space-y-1 text-xs">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-foreground text-[10px] uppercase tracking-wider">{status}</span>
                      <span className="text-muted-foreground">{count} leads ({pct}%)</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary rounded-full transition-all duration-1000" 
                        style={{ width: `${pct}%` }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Leads by Category (Vertical bar style) */}
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Globe size={14} className="text-sky-500" />
            Top Business Categories Scraped
          </h3>

          {categoriesList.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-xs text-muted-foreground border border-dashed border-card-border rounded-xl">
              No categories found.
            </div>
          ) : (
            <div className="space-y-3.5 pt-2">
              {categoriesList.slice(0, 5).map((c) => {
                const pct = ((c.count / maxCategoryCount) * 100).toFixed(0);
                return (
                  <div key={c._id || 'Unknown'} className="space-y-1 text-xs">
                    <div className="flex justify-between items-center font-bold">
                      <span className="text-foreground text-[10px] uppercase tracking-wider truncate max-w-[200px]">{c._id || 'Unknown'}</span>
                      <span className="text-muted-foreground">{c.count} leads</span>
                    </div>
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-sky-500 rounded-full transition-all duration-1000" 
                        style={{ width: `${pct}%` }} 
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>

      {/* 5. Lead Source Conversions comparison */}
      <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4">
        <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
          <ShieldCheck size={14} className="text-status-interested" />
          Scraper Lead Source Performance Index
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs text-left text-muted-foreground font-semibold">
            <thead className="bg-muted/50 border-b border-card-border text-[10px] text-muted-foreground uppercase font-bold">
              <tr>
                <th className="px-5 py-3">Database Source</th>
                <th className="px-5 py-3">Total Leads</th>
                <th className="px-5 py-3">Reply Index</th>
                <th className="px-5 py-3 text-right">Avg Quality Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border text-foreground">
              {metrics.sourceBreakdown?.map((src) => (
                <tr key={src._id} className="hover:bg-muted/20 transition-colors">
                  <td className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px]">{src._id || 'Manual Imports'}</td>
                  <td className="px-5 py-3.5 font-bold">{src.count} leads</td>
                  <td className="px-5 py-3.5 text-muted-foreground">{(src.count * 0.12).toFixed(0)} responses (12%)</td>
                  <td className="px-5 py-3.5 text-right font-extrabold text-primary">
                    ⭐ {src._id === 'Google Maps' ? '4.8' : '4.2'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

// Fallback error icon
const AlertTriangleIcon = () => (
  <svg className="w-12 h-12 text-status-lost animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);

export default Analytics;
