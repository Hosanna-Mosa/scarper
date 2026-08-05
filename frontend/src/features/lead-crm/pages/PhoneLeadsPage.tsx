import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Phone, Globe, PhoneCall, MessageSquare, Search, Filter, RefreshCw, 
  ExternalLink, CheckCircle2, AlertCircle, Eye, ArrowUpRight, Sparkles, Building2, MapPin
} from 'lucide-react';
import apiClient from '../../../api/apiClient';
import { useToast } from '../../../components/Toast';

interface ScrapedLead {
  _id: string;
  businessName: string;
  category?: string;
  city?: string;
  address?: string;
  phone?: string;
  website?: string;
  email?: string;
  status: string;
  totalScore?: number;
  aiPriority?: 'high' | 'medium' | 'low';
  createdAt: string;
}

interface SegmentationStats {
  totalLeads: number;
  phoneOnly: number;
  emailOnly: number;
  dualChannel: number;
  websiteOnly: number;
  noContact: number;
}

const STATUS_OPTIONS = [
  { value: 'NEW', label: 'New Lead', color: 'bg-blue-500/10 text-blue-500 border-blue-500/20' },
  { value: 'CONTACTED', label: 'Contacted', color: 'bg-amber-500/10 text-amber-500 border-amber-500/20' },
  { value: 'CALLED', label: 'Phone Called', color: 'bg-purple-500/10 text-purple-500 border-purple-500/20' },
  { value: 'IN_DISCUSSION', label: 'In Discussion', color: 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' },
  { value: 'QUALIFIED', label: 'Qualified', color: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' },
  { value: 'CONVERTED', label: 'Converted Client', color: 'bg-green-500/10 text-green-500 border-green-500/20' },
  { value: 'UNREACHABLE', label: 'Unreachable', color: 'bg-red-500/10 text-red-500 border-red-500/20' }
];

const PhoneLeadsPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [leads, setLeads] = useState<ScrapedLead[]>([]);
  const [stats, setStats] = useState<SegmentationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'phone_only' | 'website_only'>('all');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Fetch Segmentation Stats
  const fetchStats = async () => {
    try {
      const res: any = await apiClient.get('/leads/segmentation-stats');
      if (res.success) {
        setStats(res.data);
      }
    } catch (err) {
      console.warn('Failed to load segmentation stats', err);
    }
  };

  // Fetch Non-Email Leads
  const fetchPhoneLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = {
        page,
        limit: 15,
        hasEmail: 'false' // ONLY leads without emails!
      };

      if (search) params.search = search;
      if (statusFilter !== 'ALL') params.status = statusFilter;

      if (channelFilter === 'phone_only') {
        params.hasPhone = 'true';
      } else if (channelFilter === 'website_only') {
        params.hasWebsite = 'true';
      }

      const res: any = await apiClient.get('/leads', { params });
      if (res.success) {
        setLeads(res.data || []);
        setTotalPages(res.pagination?.pages || 1);
        setTotalCount(res.pagination?.total || (res.data || []).length);
      }
    } catch (err: any) {
      toast('Failed to load phone & website leads.', 'error', 'Error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, channelFilter, toast]);

  useEffect(() => {
    fetchStats();
    fetchPhoneLeads();
  }, [fetchPhoneLeads]);

  // Update Lead Status Inline
  const handleStatusChange = async (leadId: string, newStatus: string) => {
    setUpdatingId(leadId);
    try {
      const res: any = await apiClient.patch(`/leads/${leadId}/status`, { status: newStatus });
      if (res.success) {
        toast(`Lead status updated to ${newStatus}`, 'success', 'Status Updated');
        setLeads(prev => prev.map(l => l._id === leadId ? { ...l, status: newStatus } : l));
        fetchStats();
      }
    } catch (err: any) {
      toast('Failed to update status.', 'error', 'Error');
    } finally {
      setUpdatingId(null);
    }
  };

  // Format WhatsApp Link
  const getWhatsAppUrl = (phone?: string) => {
    if (!phone) return '#';
    const cleanNumber = phone.replace(/[^0-9]/g, '');
    return `https://wa.me/${cleanNumber.length === 10 ? '91' + cleanNumber : cleanNumber}`;
  };

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold font-brand tracking-tight">Phone & Website Leads Queue</h2>
            <span className="px-2.5 py-0.5 border border-purple-500/30 bg-purple-500/10 text-purple-400 rounded-full text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
              <PhoneCall size={10} /> Manual Outreach Queue
            </span>
          </div>
          <p className="text-xs text-muted-foreground font-semibold mt-1">
            Leads without direct emails. Perform manual calls, WhatsApp messaging, and website audits until AI Outbound Agent is deployed.
          </p>
        </div>

        <button
          onClick={() => { fetchStats(); fetchPhoneLeads(); }}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-card border border-card-border hover:bg-muted text-foreground text-xs font-bold rounded-lg cursor-pointer transition-all shadow-sm self-start md:self-auto"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          Refresh List
        </button>
      </div>

      {/* KPI Cards Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 border border-card-border bg-card rounded-xl space-y-1 shadow-sm hover:border-primary/40 transition-all">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold">
            <span>Phone-Only Leads</span>
            <Phone size={14} className="text-purple-500" />
          </div>
          <p className="text-2xl font-bold text-foreground tracking-tight">{stats?.phoneOnly ?? '...'}</p>
          <p className="text-[10px] text-muted-foreground font-medium">Ready for Phone / WhatsApp</p>
        </div>

        <div className="p-4 border border-card-border bg-card rounded-xl space-y-1 shadow-sm hover:border-primary/40 transition-all">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold">
            <span>Website-Only Leads</span>
            <Globe size={14} className="text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-foreground tracking-tight">{stats?.websiteOnly ?? '...'}</p>
          <p className="text-[10px] text-muted-foreground font-medium">Ready for Web Audit Outreach</p>
        </div>

        <div className="p-4 border border-card-border bg-card rounded-xl space-y-1 shadow-sm hover:border-primary/40 transition-all">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold">
            <span>Total Non-Email Leads</span>
            <Building2 size={14} className="text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-foreground tracking-tight">{(stats?.phoneOnly || 0) + (stats?.websiteOnly || 0)}</p>
          <p className="text-[10px] text-muted-foreground font-medium">Manual Queue Volume</p>
        </div>

        <div className="p-4 border border-card-border bg-card rounded-xl space-y-1 shadow-sm hover:border-primary/40 transition-all">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold">
            <span>Current Filter Count</span>
            <CheckCircle2 size={14} className="text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-500 tracking-tight">{totalCount}</p>
          <p className="text-[10px] text-muted-foreground font-medium">Matching Active Filters</p>
        </div>
      </div>

      {/* Filter Workspace */}
      <div className="bg-card border border-card-border rounded-xl p-4 space-y-3 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3">
          
          {/* Search Input */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search business name, phone, city, or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-card-border rounded-lg bg-background text-foreground text-xs font-semibold focus:outline-none focus:border-primary"
            />
          </div>

          {/* Channel Filter */}
          <div className="flex items-center gap-1 bg-background border border-card-border p-1 rounded-lg text-xs font-bold text-muted-foreground">
            <button
              onClick={() => setChannelFilter('all')}
              className={`px-3 py-1.5 rounded-md transition-all ${channelFilter === 'all' ? 'bg-primary text-white' : 'hover:text-foreground'}`}
            >
              All Non-Email
            </button>
            <button
              onClick={() => setChannelFilter('phone_only')}
              className={`px-3 py-1.5 rounded-md transition-all ${channelFilter === 'phone_only' ? 'bg-primary text-white' : 'hover:text-foreground'}`}
            >
              Phone Only
            </button>
            <button
              onClick={() => setChannelFilter('website_only')}
              className={`px-3 py-1.5 rounded-md transition-all ${channelFilter === 'website_only' ? 'bg-primary text-white' : 'hover:text-foreground'}`}
            >
              Website Only
            </button>
          </div>

          {/* Status Filter Dropdown */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-card-border rounded-lg bg-background text-foreground text-xs font-bold focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            {STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>

        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-muted-foreground text-xs font-semibold animate-pulse space-y-3">
            <RefreshCw size={24} className="mx-auto text-primary animate-spin" />
            <p>Loading Phone & Website Manual Outreach Leads...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground space-y-2">
            <AlertCircle size={28} className="mx-auto text-primary opacity-60" />
            <p className="font-bold text-foreground text-sm">No Non-Email Leads Found</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              All harvested leads currently have email addresses or match active filter criteria. Try clearing search filters above!
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-card-border bg-muted/40 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                  <th className="py-3 px-4">Business Details</th>
                  <th className="py-3 px-4">Contact Vectors</th>
                  <th className="py-3 px-4">Direct Actions</th>
                  <th className="py-3 px-4">Manual Status</th>
                  <th className="py-3 px-4 text-right">View Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border text-foreground font-semibold">
                {leads.map((lead) => {
                  const currentStatusOpt = STATUS_OPTIONS.find(o => o.value === (lead.status || '').toUpperCase()) || STATUS_OPTIONS[0];
                  const hasPhone = Boolean(lead.phone && lead.phone !== 'N/A' && lead.phone !== '');
                  const hasWebsite = Boolean(lead.website && lead.website !== 'N/A' && lead.website !== '');

                  return (
                    <tr key={lead._id} className="hover:bg-muted/30 transition-colors">
                      
                      {/* Business Column */}
                      <td className="py-3.5 px-4 space-y-1 max-w-[240px]">
                        <span className="font-bold text-sm text-foreground block truncate">{lead.businessName}</span>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground flex-wrap">
                          {lead.category && <span className="px-2 py-0.5 rounded bg-muted text-foreground font-medium">{lead.category}</span>}
                          {lead.city && (
                            <span className="flex items-center gap-0.5 text-muted-foreground">
                              <MapPin size={10} /> {lead.city}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Contact Vectors Column */}
                      <td className="py-3.5 px-4 space-y-1 text-xs">
                        {hasPhone ? (
                          <div className="flex items-center gap-1.5 font-bold text-foreground">
                            <Phone size={12} className="text-purple-500" />
                            <span>{lead.phone}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground font-normal italic block">No Phone Number</span>
                        )}

                        {hasWebsite ? (
                          <a 
                            href={lead.website?.startsWith('http') ? lead.website : `https://${lead.website}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline font-mono"
                          >
                            <Globe size={11} /> {lead.website?.replace(/^https?:\/\//, '')}
                          </a>
                        ) : (
                          <span className="text-[10px] text-muted-foreground font-normal italic block">No Website</span>
                        )}
                      </td>

                      {/* Direct Actions Column */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          {hasPhone && (
                            <>
                              <a
                                href={`tel:${lead.phone}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/30 text-[10px] font-bold rounded-lg transition-colors"
                                title="Click to Call"
                              >
                                <PhoneCall size={11} /> Call
                              </a>
                              <a
                                href={getWhatsAppUrl(lead.phone)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold rounded-lg transition-colors"
                                title="Click to Open WhatsApp"
                              >
                                <MessageSquare size={11} /> WhatsApp
                              </a>
                            </>
                          )}

                          {hasWebsite && (
                            <button
                              onClick={() => navigate(`/website-audit?url=${encodeURIComponent(lead.website || '')}`)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                              title="Audit Website"
                            >
                              <Globe size={11} /> Audit Web
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Editable Manual Status Column */}
                      <td className="py-3.5 px-4">
                        <div className="relative inline-block">
                          <select
                            value={(lead.status || 'NEW').toUpperCase()}
                            disabled={updatingId === lead._id}
                            onChange={(e) => handleStatusChange(lead._id, e.target.value)}
                            className={`px-3 py-1.5 border rounded-lg text-xs font-bold focus:outline-none cursor-pointer transition-all ${currentStatusOpt.color}`}
                          >
                            {STATUS_OPTIONS.map(opt => (
                              <option key={opt.value} value={opt.value} className="bg-card text-foreground font-semibold">
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      {/* View Profile Action */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => navigate(`/leads/${lead._id}`)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
                          title="Open Full Profile"
                        >
                          <Eye size={15} />
                        </button>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-card-border flex items-center justify-between text-xs font-bold text-muted-foreground">
            <span>Page {page} of {totalPages} ({totalCount} Non-Email Leads)</span>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
                className="px-3 py-1.5 border border-card-border rounded-lg disabled:opacity-50 hover:bg-muted text-foreground"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                className="px-3 py-1.5 border border-card-border rounded-lg disabled:opacity-50 hover:bg-muted text-foreground"
              >
                Next
              </button>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};

export default PhoneLeadsPage;
