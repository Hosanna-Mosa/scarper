import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, ArrowLeft, Search, ChevronLeft, ChevronRight, FileText
} from 'lucide-react';
import { useSmtpSending, EmailDeliveryItem } from '../../../hooks/useSmtpSending';

const SentEmailsPage: React.FC = () => {
  const navigate = useNavigate();
  const { getSentEmails, loading } = useSmtpSending();

  const [sentLogs, setSentLogs] = useState<EmailDeliveryItem[]>([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const loadSentLogs = async () => {
    const res = await getSentEmails({ page, limit: 15, search: searchTerm });
    setSentLogs(res.sentLogs);
    setPagination(res.pagination);
  };

  useEffect(() => {
    loadSentLogs();
  }, [page, searchTerm]);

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
            <CheckCircle2 className="w-5 h-5 text-status-interested" />
            Sent Emails Log & Delivery Records
          </h2>
        </div>
      </div>

      {/* Filter */}
      <div className="bg-card border border-card-border p-3.5 rounded-2xl shadow-sm">
        <div className="relative">
          <Search size={14} className="absolute left-3 top-3 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search sent emails by recipient or subject..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-3 py-2 text-xs border border-card-border rounded-xl bg-background focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-muted/40 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : sentLogs.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <FileText size={36} className="text-muted-foreground/30 mx-auto" />
            <p className="text-xs font-bold text-foreground">No Delivered Emails Logged Yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/20 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="p-3">Recipient Email</th>
                  <th className="p-3">Subject Line</th>
                  <th className="p-3">Sent Time</th>
                  <th className="p-3">Message ID</th>
                  <th className="p-3">Provider</th>
                  <th className="p-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {sentLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-muted/30 transition-colors font-medium">
                    <td className="p-3 font-bold text-foreground font-mono text-[11px]">
                      {log.recipientEmail}
                    </td>
                    <td className="p-3 font-semibold text-foreground">
                      {log.subject}
                    </td>
                    <td className="p-3 text-muted-foreground text-[11px]">
                      {log.sentAt ? new Date(log.sentAt).toLocaleString() : 'N/A'}
                    </td>
                    <td className="p-3 font-mono text-[10px] text-muted-foreground max-w-xs truncate">
                      {log.messageId || 'N/A'}
                    </td>
                    <td className="p-3 text-muted-foreground text-[11px]">
                      {log.provider}
                    </td>
                    <td className="p-3 text-right">
                      <span className="px-2.5 py-0.5 text-[9px] font-bold rounded-full bg-status-interested/10 text-status-interested border border-status-interested/20">
                        DELIVERED
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {pagination.pages > 1 && (
          <div className="p-4 border-t border-card-border flex justify-between items-center text-xs">
            <span className="text-[11px] text-muted-foreground">
              Page {pagination.page} of {pagination.pages} ({pagination.total} total delivered)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 border border-card-border rounded-lg disabled:opacity-50"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage(p => p + 1)}
                className="p-1.5 border border-card-border rounded-lg disabled:opacity-50"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default SentEmailsPage;
