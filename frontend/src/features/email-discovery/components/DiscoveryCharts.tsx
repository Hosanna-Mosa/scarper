import React from 'react';
import { EmailDiscoveryMetrics } from '../../../hooks/useEmailDiscovery';
import { Globe, Mail, CheckCircle2, Clock, XCircle, Search } from 'lucide-react';

interface Props {
  metrics: EmailDiscoveryMetrics | null;
}

export const DiscoveryCharts: React.FC<Props> = ({ metrics }) => {
  const m = metrics || {
    totalLeads: 0,
    withEmailTotal: 0,
    emailCoveragePercentage: 0,
    breakdown: { googleMaps: 0, websiteDiscovered: 0, manual: 0 },
    discoveryEngineStatus: { pending: 0, found: 0, notFound: 0, failed: 0 }
  };

  const gmapsPercent = m.withEmailTotal > 0 ? Math.round((m.breakdown.googleMaps / m.withEmailTotal) * 100) : 0;
  const websitePercent = m.withEmailTotal > 0 ? Math.round((m.breakdown.websiteDiscovered / m.withEmailTotal) * 100) : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Email Coverage & Source Distribution */}
      <div className="bg-card border border-card-border rounded-xl p-5 space-y-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-card-border pb-3">
          <div>
            <h3 className="font-brand font-bold text-sm text-foreground">Email Source Distribution</h3>
            <p className="text-xs text-muted-foreground">Original Google Maps vs Discovered Website Emails</p>
          </div>
          <span className="px-2.5 py-1 text-xs font-semibold bg-primary/10 text-primary rounded-full">
            {m.emailCoveragePercentage}% Coverage
          </span>
        </div>

        {/* Coverage Progress Bar */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-muted-foreground">Total Email Coverage</span>
            <span className="text-foreground">{m.withEmailTotal} / {m.totalLeads} Leads</span>
          </div>
          <div className="w-full h-3 bg-muted rounded-full overflow-hidden flex">
            <div 
              style={{ width: `${m.emailCoveragePercentage}%` }} 
              className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-500 rounded-full"
            />
          </div>
        </div>

        {/* Source breakdown bars */}
        <div className="space-y-4 pt-2">
          {/* Google Maps */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Mail size={14} className="text-purple-500" />
                <span className="font-medium text-foreground">Google Maps Scraper</span>
              </div>
              <span className="font-bold text-foreground">{m.breakdown.googleMaps} ({gmapsPercent}%)</span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div 
                style={{ width: `${gmapsPercent}%` }}
                className="bg-purple-500 h-full rounded-full transition-all duration-300"
              />
            </div>
          </div>

          {/* Website Discovered */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Globe size={14} className="text-sky-500" />
                <span className="font-medium text-foreground">Discovered via Website Crawler</span>
              </div>
              <span className="font-bold text-foreground">{m.breakdown.websiteDiscovered} ({websitePercent}%)</span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div 
                style={{ width: `${websitePercent}%` }}
                className="bg-sky-500 h-full rounded-full transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Chart 2: Discovery Engine Execution Status */}
      <div className="bg-card border border-card-border rounded-xl p-5 space-y-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-card-border pb-3">
          <div>
            <h3 className="font-brand font-bold text-sm text-foreground">Engine Execution Breakdown</h3>
            <p className="text-xs text-muted-foreground">Current Status of Discovery Pipeline</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-teal-500/10 border border-teal-500/20 rounded-lg space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-teal-600 dark:text-teal-400">
              <span className="flex items-center gap-1.5"><CheckCircle2 size={14} /> Found</span>
              <span>{m.discoveryEngineStatus.found}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">Successfully extracted & saved</p>
          </div>

          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
              <span className="flex items-center gap-1.5"><Clock size={14} /> Pending</span>
              <span>{m.discoveryEngineStatus.pending}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">Ready for discovery crawl</p>
          </div>

          <div className="p-3 bg-muted border border-card-border rounded-lg space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
              <span className="flex items-center gap-1.5"><Search size={14} /> Not Found</span>
              <span>{m.discoveryEngineStatus.notFound}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">No email found on website</p>
          </div>

          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg space-y-1">
            <div className="flex items-center justify-between text-xs font-semibold text-rose-600 dark:text-rose-400">
              <span className="flex items-center gap-1.5"><XCircle size={14} /> Failed</span>
              <span>{m.discoveryEngineStatus.failed}</span>
            </div>
            <p className="text-[11px] text-muted-foreground">Crawl error or timeout</p>
          </div>
        </div>
      </div>
    </div>
  );
};
