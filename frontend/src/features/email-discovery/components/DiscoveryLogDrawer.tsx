import React from 'react';
import { X, Globe, Mail, AlertTriangle, FileText } from 'lucide-react';
import { DiscoveryLeadItem } from '../../../hooks/useEmailDiscovery';

interface Props {
  lead: DiscoveryLeadItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const DiscoveryLogDrawer: React.FC<Props> = ({ lead, isOpen, onClose }) => {
  if (!isOpen || !lead) return null;

  const logs = lead.emailDiscoveryLog || [];
  const latestLog = logs.length > 0 ? logs[logs.length - 1] : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div 
        className="w-full max-w-md bg-card border-l border-card-border h-full shadow-2xl flex flex-col justify-between overflow-hidden animate-in slide-in-from-right duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="p-5 border-b border-card-border flex items-center justify-between bg-muted/40">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-primary" />
            <div>
              <h3 className="font-brand font-bold text-base text-foreground truncate max-w-[260px]">
                {lead.businessName}
              </h3>
              <p className="text-xs text-muted-foreground">Crawl Execution & Discovery Log</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
          {/* Summary Box */}
          <div className="bg-muted/50 border border-card-border rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Status:</span>
              <span className="font-bold text-foreground">{lead.emailDiscoveryStatus || 'PENDING'}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Current Email:</span>
              <span className="font-mono font-semibold text-primary">{lead.email || 'None'}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Email Source:</span>
              <span className="font-semibold text-foreground">{lead.emailSource || 'GOOGLE_MAPS'}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Source Page:</span>
              <span className="truncate max-w-[200px] text-muted-foreground font-mono">
                {lead.emailDiscoverySourceUrl || lead.website || 'N/A'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Total Duration:</span>
              <span className="font-mono text-foreground">
                {lead.emailDiscoveryDuration ? `${(lead.emailDiscoveryDuration / 1000).toFixed(2)}s` : 'N/A'}
              </span>
            </div>
          </div>

          {/* Visited Pages List */}
          <div className="space-y-2">
            <h4 className="font-brand font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Globe size={13} className="text-primary" /> Visited Website Pages ({latestLog?.pagesVisited?.length || 0})
            </h4>

            {latestLog?.pagesVisited && latestLog.pagesVisited.length > 0 ? (
              <div className="space-y-1.5 bg-card border border-card-border rounded-xl p-3 max-h-48 overflow-y-auto">
                {latestLog.pagesVisited.map((pageUrl, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-[11px] font-mono text-foreground hover:text-primary transition-colors py-0.5 border-b border-card-border/50 last:border-0">
                    <span className="text-muted-foreground font-bold text-[10px] w-4">{idx + 1}.</span>
                    <a href={pageUrl} target="_blank" rel="noreferrer" className="truncate hover:underline">
                      {pageUrl}
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic bg-muted/40 p-3 rounded-lg text-center">
                No crawl logs recorded yet.
              </p>
            )}
          </div>

          {/* Extracted Candidate Emails */}
          <div className="space-y-2">
            <h4 className="font-brand font-bold text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Mail size={13} className="text-teal-500" /> Extracted Candidate Emails ({latestLog?.emailsFound?.length || 0})
            </h4>

            {latestLog?.emailsFound && latestLog.emailsFound.length > 0 ? (
              <div className="space-y-1.5 bg-card border border-card-border rounded-xl p-3">
                {latestLog.emailsFound.map((candidate, idx) => {
                  const isChosen = candidate === lead.email;
                  return (
                    <div
                      key={idx}
                      className={`flex items-center justify-between p-2 rounded-lg border text-xs font-mono transition-colors ${
                        isChosen
                          ? 'bg-teal-500/10 border-teal-500/30 text-teal-600 dark:text-teal-400 font-bold'
                          : 'bg-muted/40 border-card-border text-foreground'
                      }`}
                    >
                      <span className="truncate">{candidate}</span>
                      {isChosen ? (
                        <span className="text-[10px] px-2 py-0.5 bg-teal-500 text-white font-sans font-bold rounded">
                          CHOSEN
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground font-sans">
                          REJECTED
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic bg-muted/40 p-3 rounded-lg text-center">
                No candidate emails found during crawl.
              </p>
            )}
          </div>

          {/* Error Details */}
          {latestLog?.error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-1">
              <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-bold text-xs">
                <AlertTriangle size={14} /> Discovery Execution Error
              </div>
              <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80 font-mono leading-relaxed">
                {latestLog.error}
              </p>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="p-4 border-t border-card-border bg-muted/40 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-primary text-white text-xs font-semibold rounded-lg hover:bg-primary-hover transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
