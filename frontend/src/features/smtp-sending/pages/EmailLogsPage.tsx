import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FileText, ArrowLeft, Search, ShieldCheck
} from 'lucide-react';
import { useSmtpSending, EmailDeliveryItem } from '../../../hooks/useSmtpSending';

const EmailLogsPage: React.FC = () => {
  const navigate = useNavigate();
  const { getEmailLogs, loading } = useSmtpSending();

  const [logs, setLogs] = useState<EmailDeliveryItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    getEmailLogs().then((data) => setLogs(data || []));
  }, [getEmailLogs]);

  const filteredLogs = logs.filter((log) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      log.recipientEmail.toLowerCase().includes(term) ||
      log.subject.toLowerCase().includes(term) ||
      (log.messageId || '').toLowerCase().includes(term) ||
      (log.status || '').toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/email/send')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to Send Workstation
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary" />
            SMTP System Audit Logs & Message IDs
          </h2>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search logs by recipient, subject, or message ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-card-border rounded-xl bg-background focus:outline-none"
          />
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-muted/40 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <ShieldCheck size={36} className="text-muted-foreground/30 mx-auto" />
            <p className="text-xs font-bold text-foreground">No Audit Logs Recorded</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/20 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="p-3">Timestamp</th>
                  <th className="p-3">Recipient</th>
                  <th className="p-3">Subject Line</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">SMTP Server Response / Message ID</th>
                  <th className="p-3 text-right">Provider</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {filteredLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-muted/30 transition-colors font-medium">
                    <td className="p-3 text-muted-foreground font-mono text-[11px]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3 font-bold text-foreground font-mono text-[11px]">
                      {log.recipientEmail}
                    </td>
                    <td className="p-3 font-semibold text-foreground">
                      {log.subject}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${log.status === 'delivered' ? 'bg-status-interested/10 text-status-interested border-status-interested/20' : log.status === 'failed' ? 'bg-status-lost/10 text-status-lost border-status-lost/20' : 'bg-muted text-muted-foreground'}`}>
                        {log.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-[10px] text-muted-foreground max-w-xs truncate">
                      {log.smtpResponse || log.errorMessage || log.messageId || 'N/A'}
                    </td>
                    <td className="p-3 text-right text-muted-foreground text-[11px]">
                      {log.provider}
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

export default EmailLogsPage;
