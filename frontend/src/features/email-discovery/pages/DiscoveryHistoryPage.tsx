import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, History, RefreshCw, Globe, Clock, CheckCircle2, XCircle, AlertCircle, Play, ExternalLink } from 'lucide-react';
import { useEmailDiscovery, DiscoveryLeadItem } from '../../../hooks/useEmailDiscovery';

export const DiscoveryHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { loading, getHistory, runSingle } = useEmailDiscovery();

  const [historyItems, setHistoryItems] = useState<DiscoveryLeadItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, totalPages: 1, totalItems: 0 });
  const [statusFilter, setStatusFilter] = useState('ALL');

  const loadHistory = useCallback(async () => {
    const res = await getHistory({
      page: pagination.page,
      limit: pagination.limit,
      status: statusFilter !== 'ALL' ? statusFilter : undefined
    });

    if (res && res.data) {
      setHistoryItems(res.data);
      setPagination(prev => ({
        ...prev,
        totalItems: res.pagination?.totalItems || 0,
        totalPages: res.pagination?.totalPages || 1
      }));
    }
  }, [getHistory, pagination.page, pagination.limit, statusFilter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleRetry = async (leadId: string) => {
    try {
      await runSingle(leadId);
      loadHistory();
    } catch (e) {}
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'FOUND':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 rounded-full"><CheckCircle2 size={11} /> FOUND</span>;
      case 'FAILED':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-full"><XCircle size={11} /> FAILED</span>;
      case 'NOT_FOUND':
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-muted text-muted-foreground border border-card-border rounded-full"><AlertCircle size={11} /> NOT FOUND</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded-full"><Clock size={11} /> PENDING</span>;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Navigation Header */}
      <div className="flex items-center justify-between border-b border-card-border pb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/email-discovery')}
            className="p-2 bg-muted hover:bg-card-border rounded-xl text-foreground transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-xl font-brand font-bold text-foreground flex items-center gap-2">
              <History className="text-primary" size={20} /> Discovery Execution History
            </h1>
            <p className="text-xs text-muted-foreground">Historical log of all website email crawl runs</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-muted/50 border border-card-border rounded-lg text-xs font-medium text-foreground cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="FOUND">Found</option>
            <option value="NOT_FOUND">Not Found</option>
            <option value="FAILED">Failed</option>
          </select>

          <button
            onClick={loadHistory}
            disabled={loading}
            className="p-2 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-hover transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* History Datatable */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-card-border text-muted-foreground font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Business / Lead</th>
                <th className="py-3.5 px-4">Website</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Discovered Email</th>
                <th className="py-3.5 px-4">Source URL</th>
                <th className="py-3.5 px-4">Duration</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {historyItems.map((item) => (
                <tr key={item._id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-foreground hover:text-primary cursor-pointer" onClick={() => navigate(`/email-discovery/${item._id}`)}>
                      {item.businessName}
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    {item.website ? (
                      <a href={item.website.startsWith('http') ? item.website : `https://${item.website}`} target="_blank" rel="noreferrer" className="text-primary hover:underline flex items-center gap-1 max-w-[160px] truncate">
                        <Globe size={11} className="shrink-0" />
                        <span className="truncate">{item.website.replace(/^https?:\/\//, '')}</span>
                      </a>
                    ) : <span className="text-muted-foreground italic">None</span>}
                  </td>

                  <td className="py-3.5 px-4">
                    {getStatusBadge(item.emailDiscoveryStatus)}
                  </td>

                  <td className="py-3.5 px-4 font-mono">
                    {item.email ? <span className="text-foreground font-semibold">{item.email}</span> : <span className="text-muted-foreground italic">—</span>}
                  </td>

                  <td className="py-3.5 px-4 font-mono text-[11px] text-muted-foreground">
                    {item.emailDiscoverySourceUrl ? (
                      <a href={item.emailDiscoverySourceUrl} target="_blank" rel="noreferrer" className="hover:underline text-muted-foreground flex items-center gap-1 max-w-[180px] truncate">
                        <span className="truncate">{item.emailDiscoverySourceUrl.replace(/^https?:\/\//, '')}</span>
                        <ExternalLink size={10} className="shrink-0" />
                      </a>
                    ) : 'N/A'}
                  </td>

                  <td className="py-3.5 px-4 font-mono text-muted-foreground">
                    {item.emailDiscoveryDuration ? `${(item.emailDiscoveryDuration / 1000).toFixed(1)}s` : 'N/A'}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => handleRetry(item._id)}
                      disabled={!item.website}
                      className="p-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg transition-colors cursor-pointer disabled:opacity-30"
                      title="Run / Retry Discovery"
                    >
                      <Play size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {historyItems.length === 0 && (
          <div className="p-8 text-center text-xs text-muted-foreground">
            No execution history logs found.
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between bg-card border border-card-border px-4 py-3 rounded-xl">
          <span className="text-xs text-muted-foreground">
            Page <strong className="text-foreground">{pagination.page}</strong> of <strong className="text-foreground">{pagination.totalPages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
              disabled={pagination.page <= 1}
              className="px-3 py-1.5 bg-muted text-foreground text-xs font-medium rounded-lg disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPagination(prev => ({ ...prev, page: Math.min(pagination.totalPages, prev.page + 1) }))}
              disabled={pagination.page >= pagination.totalPages}
              className="px-3 py-1.5 bg-muted text-foreground text-xs font-medium rounded-lg disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DiscoveryHistoryPage;
