import React from 'react';
import { Play, RotateCcw, RefreshCw, Download, Zap } from 'lucide-react';

interface Props {
  onRunBatch: (params: { retryFailed?: boolean }) => void;
  onRefresh: () => void;
  onExportCsv: () => void;
  loading: boolean;
}

export const DiscoveryActionBar: React.FC<Props> = ({
  onRunBatch,
  onRefresh,
  onExportCsv,
  loading
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-card-border p-4 rounded-xl shadow-sm">
      <div className="flex items-center gap-2">
        <Zap size={18} className="text-primary animate-pulse" />
        <div>
          <h2 className="font-brand font-bold text-sm text-foreground">Email Discovery Control Center</h2>
          <p className="text-xs text-muted-foreground">Automated multi-page website email crawling engine</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => onRunBatch({ retryFailed: false })}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg shadow-sm transition-all disabled:opacity-50 cursor-pointer"
        >
          <Play size={14} /> Run Batch Discovery
        </button>

        <button
          onClick={() => onRunBatch({ retryFailed: true })}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 text-xs font-semibold rounded-lg transition-all disabled:opacity-50 cursor-pointer"
        >
          <RotateCcw size={14} /> Retry Failed
        </button>

        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-muted hover:bg-card-border text-foreground text-xs font-medium rounded-lg border border-card-border transition-all disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>

        <button
          onClick={onExportCsv}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-muted hover:bg-card-border text-foreground text-xs font-medium rounded-lg border border-card-border transition-all disabled:opacity-50 cursor-pointer"
        >
          <Download size={14} /> Export CSV
        </button>
      </div>
    </div>
  );
};
