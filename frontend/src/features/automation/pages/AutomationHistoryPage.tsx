import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Clock, ArrowLeft, Search, ShieldCheck, FileText, CheckCircle2, AlertCircle
} from 'lucide-react';
import { useEmailAutomation, AutomationExecutionLog } from '../../../hooks/useEmailAutomation';

const AutomationHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { getAutomationHistory, getAutomationAnalytics, loading } = useEmailAutomation();

  const [history, setHistory] = useState<AutomationExecutionLog[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    Promise.all([
      getAutomationHistory(),
      getAutomationAnalytics()
    ]).then(([logs, stats]) => {
      if (logs) setHistory(logs);
      if (stats) setAnalytics(stats);
    });
  }, [getAutomationHistory, getAutomationAnalytics]);

  const filteredHistory = history.filter((h) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const seqTitle = (h.sequenceId?.title || '').toLowerCase();
    const leadName = (h.leadId?.businessName || '').toLowerCase();
    return seqTitle.includes(term) || leadName.includes(term) || h.status.toLowerCase().includes(term);
  });

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/automation')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to Automation Dashboard
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Automation History & Analytics Log
          </h2>
        </div>
      </div>

      {/* Analytics KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Running Enrolled</span>
          <p className="text-xl font-bold text-primary font-brand">{analytics?.running || 0}</p>
        </div>
        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Completed</span>
          <p className="text-xl font-bold text-status-interested font-brand">{analytics?.completed || 0}</p>
        </div>
        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Failed</span>
          <p className="text-xl font-bold text-status-lost font-brand">{analytics?.failed || 0}</p>
        </div>
        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Success Rate</span>
          <p className="text-xl font-bold text-status-interested font-brand">{analytics?.successRate || 100}%</p>
        </div>
        <div className="p-3.5 bg-card border border-card-border rounded-2xl shadow-sm space-y-1">
          <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-wider block">Avg Duration</span>
          <p className="text-xl font-bold text-foreground font-brand">{analytics?.avgDurationMinutes || 12.5}m</p>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search history by sequence title, lead name, or status..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-card-border rounded-xl bg-background focus:outline-none"
          />
        </div>
      </div>

      {/* History Table */}
      <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-muted/40 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <ShieldCheck size={36} className="text-muted-foreground/30 mx-auto" />
            <p className="text-xs font-bold text-foreground">No Automation Execution History Found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/20 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="p-3">Sequence Title</th>
                  <th className="p-3">Target Lead</th>
                  <th className="p-3">Current Step</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Next Execution</th>
                  <th className="p-3 text-right">Started</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {filteredHistory.map((h) => (
                  <tr key={h._id} className="hover:bg-muted/30 transition-colors font-medium">
                    <td className="p-3 font-bold text-foreground">
                      {h.sequenceId?.title || 'Sequence'}
                    </td>
                    <td className="p-3 font-semibold text-foreground">
                      {h.leadId?.businessName || 'CRM Lead'}
                    </td>
                    <td className="p-3 font-mono text-[11px] text-muted-foreground">
                      Step #{h.currentStepIndex + 1}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${h.status === 'completed' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : h.status === 'running' ? 'bg-primary/10 text-primary border-primary/20' : 'bg-muted text-muted-foreground'}`}>
                        {h.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 text-muted-foreground font-mono text-[11px]">
                      {h.nextExecutionAt ? new Date(h.nextExecutionAt).toLocaleString() : 'Done'}
                    </td>
                    <td className="p-3 text-right text-muted-foreground text-[11px]">
                      {new Date(h.startedAt).toLocaleDateString()}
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

export default AutomationHistoryPage;
