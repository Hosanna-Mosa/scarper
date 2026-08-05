import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  AlertCircle, ArrowLeft, RefreshCw, FileText, X, Check
} from 'lucide-react';
import { useSmtpSending, EmailDeliveryItem } from '../../../hooks/useSmtpSending';
import { useToast } from '../../../components/Toast';

const FailedEmailsPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getFailedEmails, retryFailed, loading } = useSmtpSending();

  const [failedLogs, setFailedLogs] = useState<EmailDeliveryItem[]>([]);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [detailModalItem, setDetailModalItem] = useState<EmailDeliveryItem | null>(null);

  const loadFailed = async () => {
    const data = await getFailedEmails();
    setFailedLogs(data);
  };

  useEffect(() => {
    loadFailed();
  }, []);

  const handleRetrySingle = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRetryingId(id);
    try {
      const result = await retryFailed(id);
      if (result) {
        toast(`Email successfully retried and delivered to ${result.recipientEmail}`, 'success', 'Retry Successful');
        loadFailed();
      }
    } catch (err: any) {
      toast(err.message || 'Retry failed', 'error', 'Retry Error');
    } finally {
      setRetryingId(null);
    }
  };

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
            <AlertCircle className="w-5 h-5 text-status-lost" />
            Failed Emails & Retry Station ({failedLogs.length})
          </h2>
        </div>
      </div>

      {/* Datatable */}
      <div className="bg-card border border-card-border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 bg-muted/40 animate-pulse rounded-xl" />
            ))}
          </div>
        ) : failedLogs.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <FileText size={36} className="text-muted-foreground/30 mx-auto" />
            <p className="text-xs font-bold text-foreground">No Failed Email Records Found</p>
            <p className="text-[11px] text-muted-foreground">All SMTP dispatches have completed cleanly.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/20 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="p-3">Recipient Email</th>
                  <th className="p-3">Subject Line</th>
                  <th className="p-3">Error Reason</th>
                  <th className="p-3">Retry Count</th>
                  <th className="p-3">Time</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {failedLogs.map((log) => (
                  <tr
                    key={log._id}
                    onClick={() => setDetailModalItem(log)}
                    className="hover:bg-status-lost/5 transition-colors cursor-pointer"
                  >
                    <td className="p-3 font-bold text-foreground font-mono text-[11px]">
                      {log.recipientEmail}
                    </td>
                    <td className="p-3 font-semibold text-foreground">
                      {log.subject}
                    </td>
                    <td className="p-3 text-status-lost text-[11px] font-semibold max-w-xs truncate">
                      {log.errorMessage || 'SMTP Transport Error'}
                    </td>
                    <td className="p-3 text-muted-foreground font-mono text-[11px]">
                      {log.retryCount} / {log.maxRetries}
                    </td>
                    <td className="p-3 text-muted-foreground text-[11px]">
                      {new Date(log.updatedAt).toLocaleString()}
                    </td>
                    <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => handleRetrySingle(log._id, e)}
                        disabled={retryingId === log._id}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-[11px] font-bold rounded-lg shadow transition-all cursor-pointer"
                      >
                        <RefreshCw size={12} className={retryingId === log._id ? 'animate-spin' : ''} />
                        {retryingId === log._id ? 'Retrying...' : 'Retry Dispatch'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Error Details Modal */}
      {detailModalItem && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 text-left animate-fade-in">
          <div className="bg-card border border-card-border rounded-2xl p-6 w-full max-w-lg shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-card-border pb-3">
              <h3 className="text-sm font-bold font-brand text-foreground flex items-center gap-2">
                <AlertCircle className="text-status-lost" size={16} />
                Failed Dispatch Details
              </h3>
              <button onClick={() => setDetailModalItem(null)} className="text-muted-foreground hover:text-foreground">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-muted-foreground block">Recipient</span>
                <p className="font-bold text-foreground font-mono">{detailModalItem.recipientEmail}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-muted-foreground block">Subject</span>
                <p className="font-bold text-foreground">{detailModalItem.subject}</p>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-muted-foreground block">Error Message</span>
                <p className="p-3 border border-status-lost/20 bg-status-lost/10 text-status-lost rounded-xl font-mono text-[11px] leading-relaxed">
                  {detailModalItem.errorMessage || 'Unknown SMTP error'}
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDetailModalItem(null)}
                className="px-4 py-2 border border-card-border rounded-xl font-bold text-muted-foreground hover:bg-muted"
              >
                Close
              </button>
              <button
                type="button"
                onClick={(e) => { setDetailModalItem(null); handleRetrySingle(detailModalItem._id, e); }}
                className="px-4 py-2 bg-primary text-white font-bold rounded-xl shadow cursor-pointer"
              >
                Retry Sending Now
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default FailedEmailsPage;
