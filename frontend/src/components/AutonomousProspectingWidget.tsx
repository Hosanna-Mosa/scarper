import React from 'react';
import { Zap, CheckCircle2, RefreshCw, XCircle, Clock, Search, Database, Mail, ShieldCheck, Sparkles, FileText, Send, AlertCircle } from 'lucide-react';
import { useAutonomousStatus } from '../hooks/useAutonomousStatus';

export const AutonomousProspectingWidget: React.FC = () => {
  const { statusData, refreshStatus } = useAutonomousStatus();

  if (!statusData || !statusData.hasRun) {
    return null;
  }

  const { status, currentStep, durationMs, outputs } = statusData;
  const stepProgress = outputs?.stepProgress || {
    scraping: 'pending',
    import: 'pending',
    emailDiscovery: 'pending',
    websiteAudit: 'pending',
    aiScore: 'pending',
    aiEmail: 'pending',
    smtp: 'pending'
  };

  const percentComplete = outputs?.percentComplete || (status === 'completed' ? 100 : 0);

  const getStepBadge = (st: string) => {
    if (st === 'completed') return <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">COMPLETED</span>;
    if (st === 'running') return <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 animate-pulse">RUNNING</span>;
    if (st === 'failed') return <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-red-500/10 text-red-500 border border-red-500/20">FAILED</span>;
    return <span className="px-2 py-0.5 text-[9px] font-bold rounded-full bg-muted text-muted-foreground border border-card-border">PENDING</span>;
  };

  const formatDuration = (ms?: number) => {
    if (!ms) return '0s';
    const sec = Math.floor(ms / 1000);
    const min = Math.floor(sec / 60);
    const remSec = sec % 60;
    return min > 0 ? `${min}m ${remSec}s` : `${sec}s`;
  };

  return (
    <div className="bg-card border border-primary/20 rounded-2xl p-6 shadow-md text-left space-y-5 animate-slide-in">
      
      {/* Widget Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-card-border pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20">
            <Zap size={20} className={status === 'running' ? 'animate-bounce' : ''} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold font-brand text-foreground">Autonomous Prospecting Pipeline</h3>
              <span className={`px-2.5 py-0.5 text-[9px] font-extrabold rounded-full border ${status === 'running' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse' : status === 'completed' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                {status.toUpperCase()}
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-semibold mt-0.5">
              Target: <span className="text-foreground font-bold">{outputs?.keyword || 'Hotels'}</span> in <span className="text-foreground font-bold">{outputs?.location || 'Rajahmundry'}</span> • Campaign: <span className="text-foreground font-bold">{outputs?.campaignName || 'Outreach'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-stretch sm:self-auto">
          <button
            onClick={refreshStatus}
            className="p-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-xl flex items-center gap-1"
          >
            <RefreshCw size={13} className={status === 'running' ? 'animate-spin' : ''} />
          </button>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase text-muted-foreground block">Duration</span>
            <span className="text-xs font-mono font-bold text-foreground">{formatDuration(durationMs)}</span>
          </div>
        </div>
      </div>

      {/* Main Overall Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="font-bold text-muted-foreground flex items-center gap-1.5">
            Current Active Step: <span className="text-primary font-extrabold">{currentStep || 'Initializing'}</span>
          </span>
          <span className="font-mono font-extrabold text-foreground">{percentComplete}% Complete</span>
        </div>
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden p-0.5 border border-card-border">
          <div 
            className="h-full bg-gradient-to-r from-primary via-indigo-500 to-emerald-500 rounded-full transition-all duration-500"
            style={{ width: `${percentComplete}%` }}
          />
        </div>
      </div>

      {/* Failure Reason Banner if pipeline failed */}
      {status === 'failed' && (
        <div className="flex items-start gap-2.5 p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl text-xs text-red-500 font-medium">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-500" />
          <div>
            <span className="font-bold uppercase text-[10px] tracking-wider block text-red-500">Failure Reason</span>
            <p className="text-xs text-foreground font-mono mt-0.5">{statusData.errorDetails || 'Unknown background process failure.'}</p>
          </div>
        </div>
      )}

      {/* Step Breakdown Progress Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-1">
        
        <div className="p-3 border border-card-border bg-background rounded-xl text-center space-y-1">
          <div className="flex justify-center text-primary"><Search size={16} /></div>
          <span className="text-[10px] font-bold text-foreground block">Scraping</span>
          {getStepBadge(stepProgress.scraping)}
          <span className="text-[10px] font-bold text-primary block pt-0.5">{outputs?.scrapedCount || 0} Scraped</span>
        </div>

        <div className="p-3 border border-card-border bg-background rounded-xl text-center space-y-1">
          <div className="flex justify-center text-blue-500"><Database size={16} /></div>
          <span className="text-[10px] font-bold text-foreground block">Import</span>
          {getStepBadge(stepProgress.import)}
          <span className="text-[10px] font-bold text-blue-500 block pt-0.5">{outputs?.importedCount || 0} Added</span>
        </div>

        <div className="p-3 border border-card-border bg-background rounded-xl text-center space-y-1">
          <div className="flex justify-center text-indigo-500"><Mail size={16} /></div>
          <span className="text-[10px] font-bold text-foreground block">Email Discovery</span>
          {getStepBadge(stepProgress.emailDiscovery)}
          <span className="text-[10px] font-bold text-indigo-500 block pt-0.5">{outputs?.emailsFoundCount || 0} Found</span>
        </div>

        <div className="p-3 border border-card-border bg-background rounded-xl text-center space-y-1">
          <div className="flex justify-center text-emerald-500"><ShieldCheck size={16} /></div>
          <span className="text-[10px] font-bold text-foreground block">Website Audit</span>
          {getStepBadge(stepProgress.websiteAudit)}
          <span className="text-[10px] font-bold text-emerald-500 block pt-0.5">{outputs?.auditedCount || 0} Audited</span>
        </div>

        <div className="p-3 border border-card-border bg-background rounded-xl text-center space-y-1">
          <div className="flex justify-center text-amber-500"><Sparkles size={16} /></div>
          <span className="text-[10px] font-bold text-foreground block">AI Score</span>
          {getStepBadge(stepProgress.aiScore)}
          <span className="text-[10px] font-bold text-amber-500 block pt-0.5">{outputs?.qualifiedCount || 0} Qualified</span>
        </div>

        <div className="p-3 border border-card-border bg-background rounded-xl text-center space-y-1">
          <div className="flex justify-center text-purple-500"><FileText size={16} /></div>
          <span className="text-[10px] font-bold text-foreground block">AI Email</span>
          {getStepBadge(stepProgress.aiEmail)}
          <span className="text-[10px] font-bold text-purple-500 block pt-0.5">{outputs?.emailsGeneratedCount || 0} Generated</span>
        </div>

        <div className="p-3 border border-card-border bg-background rounded-xl text-center space-y-1">
          <div className="flex justify-center text-cyan-500"><Send size={16} /></div>
          <span className="text-[10px] font-bold text-foreground block">SMTP</span>
          {getStepBadge(stepProgress.smtp)}
          <span className="text-[10px] font-bold text-cyan-500 block pt-0.5">{outputs?.emailsSentCount || 0} Sent</span>
        </div>

      </div>

      {/* Live Metric Counters */}
      <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-9 gap-2 pt-2 border-t border-card-border/50 text-center">
        
        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">Scraped</span>
          <span className="text-sm font-extrabold font-brand text-foreground">{outputs?.scrapedCount || 0}</span>
        </div>

        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">Imported</span>
          <span className="text-sm font-extrabold font-brand text-foreground">{outputs?.importedCount || 0}</span>
        </div>

        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">Duplicates</span>
          <span className="text-sm font-extrabold font-brand text-amber-500">{outputs?.duplicatesCount || 0}</span>
        </div>

        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">Emails Found</span>
          <span className="text-sm font-extrabold font-brand text-blue-500">{outputs?.emailsFoundCount || 0}</span>
        </div>

        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">Audited</span>
          <span className="text-sm font-extrabold font-brand text-emerald-500">{outputs?.auditedCount || 0}</span>
        </div>

        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">Qualified</span>
          <span className="text-sm font-extrabold font-brand text-indigo-500">{outputs?.qualifiedCount || 0}</span>
        </div>

        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">AI Emails</span>
          <span className="text-sm font-extrabold font-brand text-purple-500">{outputs?.emailsGeneratedCount || 0}</span>
        </div>

        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">Emails Sent</span>
          <span className="text-sm font-extrabold font-brand text-cyan-500">{outputs?.emailsSentCount || 0}</span>
        </div>

        <div className="p-2 border border-card-border rounded-xl">
          <span className="text-[9px] font-bold text-muted-foreground uppercase block">Skipped</span>
          <span className="text-sm font-extrabold font-brand text-gray-500">{outputs?.skippedCount || 0}</span>
        </div>

      </div>

    </div>
  );
};

export default AutonomousProspectingWidget;
