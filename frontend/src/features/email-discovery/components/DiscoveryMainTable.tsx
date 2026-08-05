import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Play, RotateCcw, ExternalLink, Copy, Check, Eye, Globe, Mail, Clock, CheckCircle2, XCircle, AlertCircle, FileText
} from 'lucide-react';
import { DiscoveryLeadItem, EmailDiscoveryStatusType, EmailSourceType } from '../../../hooks/useEmailDiscovery';

interface Props {
  leads: DiscoveryLeadItem[];
  loading: boolean;
  onRunSingle: (leadId: string) => void;
  onOpenLogDrawer: (lead: DiscoveryLeadItem) => void;
  pagination: {
    page: number;
    totalPages: number;
    totalItems: number;
    onPageChange: (page: number) => void;
  };
}

export const DiscoveryMainTable: React.FC<Props> = ({
  leads,
  loading,
  onRunSingle,
  onOpenLogDrawer,
  pagination
}) => {
  const navigate = useNavigate();
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStatusBadge = (status?: EmailDiscoveryStatusType) => {
    switch (status) {
      case 'FOUND':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 rounded-full">
            <CheckCircle2 size={11} /> FOUND
          </span>
        );
      case 'DISCOVERING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 rounded-full animate-pulse">
            <Clock size={11} className="animate-spin" /> DISCOVERING
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 rounded-full">
            <XCircle size={11} /> FAILED
          </span>
        );
      case 'NOT_FOUND':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-muted text-muted-foreground border border-card-border rounded-full">
            <AlertCircle size={11} /> NOT FOUND
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded-full">
            <Clock size={11} /> PENDING
          </span>
        );
    }
  };

  const getSourceBadge = (source?: EmailSourceType, email?: string) => {
    if (!email) return <span className="text-xs text-muted-foreground">—</span>;
    switch (source) {
      case 'WEBSITE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 rounded">
            <Globe size={10} /> WEBSITE
          </span>
        );
      case 'GOOGLE_MAPS':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 rounded">
            <Mail size={10} /> GOOGLE MAPS
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold bg-muted text-muted-foreground border border-card-border rounded">
            MANUAL
          </span>
        );
    }
  };

  if (loading && leads.length === 0) {
    return (
      <div className="bg-card border border-card-border rounded-xl p-8 text-center space-y-4 animate-pulse">
        <div className="w-10 h-10 rounded-full border-2 border-primary/20 border-t-primary animate-spin mx-auto" />
        <p className="text-xs text-muted-foreground font-medium">Fetching Email Discovery leads data...</p>
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="bg-card border border-card-border rounded-xl p-12 text-center space-y-3">
        <Globe size={40} className="text-muted-foreground mx-auto opacity-50" />
        <h3 className="font-brand font-bold text-base text-foreground">No Discovery Leads Found</h3>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
          No leads match the selected filter criteria or search query.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* DESKTOP / LAPTOP TABLE */}
      <div className="hidden lg:block bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-card-border text-muted-foreground font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Business Name</th>
                <th className="py-3.5 px-4">Website</th>
                <th className="py-3.5 px-4">Current Email</th>
                <th className="py-3.5 px-4">Source</th>
                <th className="py-3.5 px-4">Discovery Status</th>
                <th className="py-3.5 px-4">Attempts / Duration</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {leads.map((lead) => (
                <tr key={lead._id} className="hover:bg-muted/30 transition-colors group">
                  {/* Business Name */}
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-foreground hover:text-primary cursor-pointer transition-colors" onClick={() => navigate(`/email-discovery/${lead._id}`)}>
                      {lead.businessName}
                    </div>
                    <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                      {lead.city && <span>{lead.city}</span>}
                      {lead.city && lead.category && <span>•</span>}
                      {lead.category && <span className="truncate max-w-[150px]">{lead.category}</span>}
                    </div>
                  </td>

                  {/* Website */}
                  <td className="py-3.5 px-4">
                    {lead.website ? (
                      <a
                        href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline font-medium text-xs max-w-[180px] truncate"
                      >
                        <Globe size={12} className="shrink-0" />
                        <span className="truncate">{lead.website.replace(/^https?:\/\//, '')}</span>
                        <ExternalLink size={10} className="shrink-0 opacity-70" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground italic text-[11px]">No Website</span>
                    )}
                  </td>

                  {/* Current Email */}
                  <td className="py-3.5 px-4">
                    {lead.email ? (
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs text-foreground max-w-[200px] truncate">{lead.email}</span>
                        <button
                          onClick={() => handleCopy(lead.email!, `email-${lead._id}`)}
                          className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                          title="Copy Email"
                        >
                          {copiedId === `email-${lead._id}` ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
                        </button>
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic text-[11px]">No Email</span>
                    )}
                  </td>

                  {/* Source */}
                  <td className="py-3.5 px-4">
                    {getSourceBadge(lead.emailSource, lead.email)}
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4">
                    {getStatusBadge(lead.emailDiscoveryStatus)}
                  </td>

                  {/* Attempts & Duration */}
                  <td className="py-3.5 px-4 text-muted-foreground">
                    <div>Attempts: <span className="font-semibold text-foreground">{lead.emailDiscoveryAttempts || 0}</span></div>
                    {lead.emailDiscoveryDuration ? (
                      <div className="text-[10px] text-muted-foreground mt-0.5">{(lead.emailDiscoveryDuration / 1000).toFixed(1)}s</div>
                    ) : null}
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {/* Run / Retry Discovery */}
                      <button
                        onClick={() => onRunSingle(lead._id)}
                        disabled={!lead.website}
                        className="p-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-xs font-semibold transition-colors disabled:opacity-30 cursor-pointer"
                        title={lead.emailDiscoveryStatus === 'FAILED' ? 'Retry Discovery' : 'Run Discovery'}
                      >
                        {lead.emailDiscoveryStatus === 'FAILED' ? <RotateCcw size={13} /> : <Play size={13} />}
                      </button>

                      {/* Log Drawer */}
                      <button
                        onClick={() => onOpenLogDrawer(lead)}
                        className="p-1.5 bg-muted hover:bg-card-border text-muted-foreground hover:text-foreground rounded-lg transition-colors cursor-pointer"
                        title="View Crawl Log"
                      >
                        <FileText size={13} />
                      </button>

                      {/* View Single Details */}
                      <button
                        onClick={() => navigate(`/email-discovery/${lead._id}`)}
                        className="p-1.5 bg-muted hover:bg-card-border text-muted-foreground hover:text-foreground rounded-lg transition-colors cursor-pointer"
                        title="View Details"
                      >
                        <Eye size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* TABLET / MOBILE CARDS */}
      <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-4">
        {leads.map((lead) => (
          <div key={lead._id} className="bg-card border border-card-border rounded-xl p-4 space-y-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 
                  onClick={() => navigate(`/email-discovery/${lead._id}`)}
                  className="font-bold text-sm text-foreground hover:text-primary cursor-pointer"
                >
                  {lead.businessName}
                </h4>
                <p className="text-xs text-muted-foreground">{lead.category} • {lead.city}</p>
              </div>
              {getStatusBadge(lead.emailDiscoveryStatus)}
            </div>

            <div className="space-y-1.5 text-xs border-t border-card-border pt-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Website:</span>
                {lead.website ? (
                  <a href={lead.website.startsWith('http') ? lead.website : `https://${lead.website}`} target="_blank" rel="noreferrer" className="text-primary hover:underline truncate max-w-[180px]">
                    {lead.website.replace(/^https?:\/\//, '')}
                  </a>
                ) : <span className="text-muted-foreground italic">None</span>}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Email:</span>
                <span className="font-mono text-foreground">{lead.email || 'None'}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Source:</span>
                {getSourceBadge(lead.emailSource, lead.email)}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-card-border">
              <button
                onClick={() => onRunSingle(lead._id)}
                disabled={!lead.website}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Play size={12} /> Run Discovery
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onOpenLogDrawer(lead)}
                  className="p-2 bg-muted rounded-lg text-xs font-medium text-foreground hover:bg-card-border"
                  title="View Log"
                >
                  <FileText size={14} />
                </button>
                <button
                  onClick={() => navigate(`/email-discovery/${lead._id}`)}
                  className="p-2 bg-muted rounded-lg text-xs font-medium text-foreground hover:bg-card-border"
                  title="Details"
                >
                  <Eye size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* PAGINATION CONTROLS */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between bg-card border border-card-border px-4 py-3 rounded-xl">
          <span className="text-xs text-muted-foreground">
            Page <strong className="text-foreground">{pagination.page}</strong> of <strong className="text-foreground">{pagination.totalPages}</strong> ({pagination.totalItems} items)
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => pagination.onPageChange(Math.max(1, pagination.page - 1))}
              disabled={pagination.page <= 1}
              className="px-3 py-1.5 bg-muted hover:bg-card-border text-foreground text-xs font-medium rounded-lg border border-card-border disabled:opacity-40 transition-colors cursor-pointer"
            >
              Previous
            </button>
            <button
              onClick={() => pagination.onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
              disabled={pagination.page >= pagination.totalPages}
              className="px-3 py-1.5 bg-muted hover:bg-card-border text-foreground text-xs font-medium rounded-lg border border-card-border disabled:opacity-40 transition-colors cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
