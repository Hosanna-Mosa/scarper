import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Search, Filter, Mail, Globe, Phone, Star, 
  Layers, RefreshCw, ChevronLeft, ChevronRight, CheckCircle, AlertCircle
} from 'lucide-react';
import apiClient from '../../../api/apiClient';

interface PipelineLead {
  _id: string;
  businessName: string;
  category?: string;
  city?: string;
  email?: string;
  website?: string;
  phone?: string;
  rating?: string | number;
  reviewsCount?: number;
  status?: string;
  source?: string;
  createdAt?: string;
}

const MODULE_TITLES: Record<string, { title: string; color: string; desc: string }> = {
  'M1_RAW': { title: 'M1: Storage Room Raw Pool', color: 'text-amber-400 border-amber-500/30', desc: 'Raw scraped leads queued in Storage Room' },
  'M2_CRM': { title: 'M2: CRM Unique Imported', color: 'text-blue-400 border-blue-500/30', desc: 'Deduplicated unique leads imported into CRM' },
  'M3_EMAILS_FOUND': { title: 'M3: Domain Emails Found', color: 'text-emerald-400 border-emerald-500/30', desc: 'Email-qualified leads with valid domain contact addresses' },
  'M4_WEB_AUDITED': { title: 'M4: Digital Health Web Audited', color: 'text-cyan-400 border-cyan-500/30', desc: 'Leads with completed technical website audits' },
  'M5_AI_SCORED': { title: 'M5: AI Scored & Qualified', color: 'text-violet-400 border-violet-500/30', desc: 'Leads evaluated & prioritized by Qwen 2.5 AI Engine' },
  'M6_DRAFTS_BUILT': { title: 'M6: Outreach Drafts Generated', color: 'text-pink-400 border-pink-500/30', desc: 'Leads with personalized AI email drafts ready' },
  'M7_SMTP_QUEUED': { title: 'M7: Multi-SMTP Ready Queue', color: 'text-indigo-400 border-indigo-500/30', desc: 'Outreach emails enqueued for Nodemailer SMTP dispatch' },
  'NO_EMAIL_LEADS': { title: 'No Email Leads (Phone & Web Queue)', color: 'text-purple-400 border-purple-500/30', desc: 'Leads without email routed to manual phone/web telemarketing' },
  'M8_NO_EMAIL': { title: 'No Email Leads (Phone & Web Queue)', color: 'text-purple-400 border-purple-500/30', desc: 'Leads without email routed to manual phone/web telemarketing' }
};

const PipelineLeadsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const pipelineId = searchParams.get('pipelineId') || 'ALL';
  const moduleKey = searchParams.get('module') || 'M3_EMAILS_FOUND';

  const [leads, setLeads] = useState<PipelineLead[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pages, setPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  const moduleInfo = MODULE_TITLES[moduleKey] || {
    title: `Module Breakdown (${moduleKey})`,
    color: 'text-primary border-primary/30',
    desc: 'Pipeline module detailed leads view'
  };

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/leads/module-breakdown-leads', {
        params: {
          pipelineId,
          module: moduleKey,
          page,
          limit: 15,
          search
        }
      });

      const leadList = Array.isArray(res?.data) ? res.data : (res?.data?.data || []);
      const totalCount = typeof res?.total === 'number' ? res.total : (res?.data?.total || 0);
      const totalPages = typeof res?.pages === 'number' ? res.pages : (res?.data?.pages || 1);

      setLeads(leadList);
      setTotal(totalCount);
      setPages(totalPages);
    } catch (err) {
      console.error('[Pipeline Leads Fetch Error]', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
  }, [pipelineId, moduleKey]);

  useEffect(() => {
    fetchLeads();
  }, [pipelineId, moduleKey, page, search]);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-card-border pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => navigate('/dashboard')} 
              className="p-1.5 rounded-lg bg-card border border-card-border hover:border-primary/40 text-muted-foreground hover:text-foreground transition-all"
            >
              <ArrowLeft size={16} />
            </button>
            <h1 className={`text-xl font-bold font-brand flex items-center gap-2 ${moduleInfo.color.split(' ')[0]}`}>
              <Layers size={20} />
              {moduleInfo.title}
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">{moduleInfo.desc}</p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-md bg-card border border-card-border font-mono text-muted-foreground">
            Pipeline: <strong className="text-foreground">{pipelineId}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20 font-bold text-primary">
            {total} Leads Total
          </span>
          <button 
            onClick={fetchLeads}
            className="p-2 rounded-lg bg-card border border-card-border hover:border-primary/40 text-foreground transition-all"
            title="Refresh List"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Search & Filter Inputs */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search business name, email, city..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full bg-card border border-card-border rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-primary transition-all text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Leads Listing Table */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
            <RefreshCw size={24} className="animate-spin mx-auto text-primary" />
            <p>Loading filtered pipeline leads from backend...</p>
          </div>
        ) : leads.length === 0 ? (
          <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
            <AlertCircle size={28} className="mx-auto text-amber-400" />
            <p className="font-semibold text-foreground">No matching leads found for this module filter.</p>
            <p>Pipeline ID: {pipelineId} | Module: {moduleKey}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/40 border-b border-card-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Business Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Discovered Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Rating</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {leads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {lead.businessName}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {lead.category || 'Businesses'}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {lead.city || 'N/A'}
                    </td>
                    <td className="px-4 py-3">
                      {lead.email && lead.email !== 'N/A' ? (
                        <span className="inline-flex items-center gap-1 font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          <Mail size={11} /> {lead.email}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                          No Email Found
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">
                      {lead.phone || 'N/A'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                        <Star size={11} fill="currentColor" /> {lead.rating || '4.5'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-card border border-card-border text-foreground">
                        {lead.status || 'NEW'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button 
                        onClick={() => navigate(`/leads/${lead._id}`)}
                        className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 transition-all"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {pages > 1 && (
          <div className="p-3 border-t border-card-border flex items-center justify-between text-xs text-muted-foreground">
            <span>Page {page} of {pages} ({total} Total Leads)</span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded bg-card border border-card-border disabled:opacity-40 hover:text-foreground"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                disabled={page >= pages}
                onClick={() => setPage(p => Math.min(pages, p + 1))}
                className="p-1.5 rounded bg-card border border-card-border disabled:opacity-40 hover:text-foreground"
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

export default PipelineLeadsPage;
