import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Clock, ArrowLeft, Search, ShieldCheck, FileText, Sparkles
} from 'lucide-react';
import { useEmailOutreach, OutreachHistoryEntry } from '../../../hooks/useEmailOutreach';

const OutreachHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { getHistory } = useEmailOutreach();

  const [history, setHistory] = useState<OutreachHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setLoading(true);
    getHistory().then((logs) => {
      setHistory(logs || []);
      setLoading(false);
    });
  }, [getHistory]);

  const filteredHistory = history.filter((h) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (h.details || '').toLowerCase().includes(term) ||
      (h.action || '').toLowerCase().includes(term) ||
      (h.templateUsed || '').toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/email-outreach')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to Outreach Dashboard
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Email Outreach Audit & Modification History
          </h2>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Filter history by action, template, or details..."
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
            <p className="text-xs font-bold text-foreground">No Audit History Logs Found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/20 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Template Used</th>
                  <th className="p-3">Log Details</th>
                  <th className="p-3">Operator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {filteredHistory.map((log) => (
                  <tr key={log._id} className="hover:bg-muted/30 transition-colors font-medium">
                    <td className="p-3 text-muted-foreground font-mono text-[11px]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 text-[9px] font-bold rounded-md bg-primary/10 text-primary border border-primary/20">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-foreground">
                      {log.templateUsed || 'Custom'}
                    </td>
                    <td className="p-3 text-muted-foreground leading-relaxed">
                      {log.details}
                    </td>
                    <td className="p-3 text-muted-foreground text-[11px]">
                      {log.performedBy || 'System Admin'}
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

export default OutreachHistoryPage;
