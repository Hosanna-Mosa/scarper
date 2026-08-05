import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, Search, ArrowUpDown, Filter, Mail, CheckCircle2, 
  PauseCircle, PlayCircle, Eye, Trash2, HelpCircle
} from 'lucide-react';
import { useCampaigns, Campaign } from '../../../hooks/useCampaigns';
import { useToast } from '../../../components/Toast';

const CampaignList: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { campaigns, loading, error, updateCampaignStatus, deleteCampaign } = useCampaigns();

  // Search and filter states
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortField, setSortField] = useState<'name' | 'leadsCount' | 'createdAt'>('createdAt');
  const [sortAsc, setSortAsc] = useState(false);

  const handleStatusToggle = async (c: Campaign) => {
    try {
      const nextStatus = c.status === 'Active' ? 'Paused' : 'Active';
      await updateCampaignStatus(c._id, nextStatus);
      toast(`Campaign sequence set to ${nextStatus}.`, 'success', 'Status Swapped');
    } catch (err: any) {
      toast(err.message || 'Status toggle failed.', 'error', 'Error');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this campaign?')) return;
    try {
      await deleteCampaign(id);
      toast('Campaign sequence deleted successfully.', 'success', 'Removed');
    } catch (err: any) {
      toast(err.message || 'Failed to remove campaign.', 'error', 'Error');
    }
  };

  // Filter and sort computation
  const filteredCampaigns = campaigns
    .filter(c => c.name.toLowerCase().includes(search.toLowerCase()))
    .filter(c => statusFilter === 'All' || c.status === statusFilter)
    .sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];
      
      if (sortField === 'createdAt') {
        valA = new Date(a.createdAt).getTime();
        valB = new Date(b.createdAt).getTime();
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });

  const getStatusBadge = (status: string) => {
    const base = "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold border";
    switch (status) {
      case 'Active':
        return <span className={`${base} bg-status-interested/10 text-status-interested border-status-interested/25`}><PlayCircle size={10} /> Active</span>;
      case 'Paused':
        return <span className={`${base} bg-status-followup/10 text-status-followup border-status-followup/25`}><PauseCircle size={10} /> Paused</span>;
      case 'Completed':
        return <span className={`${base} bg-sky-500/10 text-sky-500 border-sky-500/25`}><CheckCircle2 size={10} /> Complete</span>;
      default:
        return <span className={`${base} bg-muted text-muted-foreground border-card-border`}><HelpCircle size={10} /> Draft</span>;
    }
  };

  if (loading && campaigns.length === 0) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="flex justify-between items-center">
          <div className="h-10 bg-card border border-card-border w-1/3 rounded-xl" />
          <div className="h-10 bg-card border border-card-border w-24 rounded-xl" />
        </div>
        <div className="h-64 bg-card border border-card-border rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* 1. Header toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-brand tracking-tight">Campaign Management Workspace</h2>
          <p className="text-xs text-muted-foreground">Build, reorder, schedule, and evaluate automated multi-step email outreach follow-up series.</p>
        </div>
        <button
          onClick={() => navigate('/campaigns/new')}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow cursor-pointer transition-colors"
        >
          <Plus size={14} /> New Campaign
        </button>
      </div>

      {/* 2. Error Message */}
      {error && (
        <div className="p-4 border border-status-lost/20 bg-status-lost/5 rounded-xl text-xs text-status-lost font-semibold">
          {error}
        </div>
      )}

      {/* 3. Filter and search bars */}
      <div className="flex items-center justify-between gap-3 flex-wrap bg-card border border-card-border p-4 rounded-xl shadow-sm">
        <div className="relative w-full sm:max-w-xs text-xs">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-muted-foreground">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Search campaigns..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex gap-2 items-center text-xs font-semibold text-muted-foreground">
          <span className="flex items-center gap-1"><Filter size={12} /> Filter:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="p-1.5 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Draft">Draft</option>
            <option value="Active">Active</option>
            <option value="Paused">Paused</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      {/* 4. Table list */}
      {filteredCampaigns.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center border border-dashed border-card-border bg-card rounded-2xl text-center space-y-4">
          <Mail size={32} className="text-muted-foreground/30 animate-pulse" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-foreground">No outreach campaigns found</h3>
            <p className="text-xs text-muted-foreground">Create a campaign to automatically queue outreach flows for scraped business profiles.</p>
          </div>
          <button 
            onClick={() => navigate('/campaigns/new')}
            className="px-4 py-2 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-lg"
          >
            Get Started
          </button>
        </div>
      ) : (
        <div className="border border-card-border bg-card rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs text-left text-muted-foreground font-semibold">
              <thead className="bg-muted/50 border-b border-card-border text-[10px] text-muted-foreground uppercase font-bold">
                <tr>
                  <th className="px-5 py-3.5">
                    <button 
                      onClick={() => { setSortField('name'); setSortAsc(p => !p); }}
                      className="flex items-center gap-1 hover:text-foreground"
                    >
                      Campaign Name <ArrowUpDown size={10} />
                    </button>
                  </th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">
                    <button 
                      onClick={() => { setSortField('leadsCount'); setSortAsc(p => !p); }}
                      className="flex items-center gap-1 hover:text-foreground"
                    >
                      Enrolled Leads <ArrowUpDown size={10} />
                    </button>
                  </th>
                  <th className="px-5 py-3.5">Outreach Dispatched</th>
                  <th className="px-5 py-3.5">Response Rate</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {filteredCampaigns.map((c) => {
                  const replyRate = c.leadsCount > 0 ? ((c.repliedCount / c.leadsCount) * 100).toFixed(0) : '0';
                  return (
                    <tr key={c._id} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-4 font-bold text-foreground max-w-xs truncate">
                        {c.name}
                        <span className="block font-medium text-[10px] text-muted-foreground mt-0.5">
                          Created {new Date(c.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-5 py-4">{getStatusBadge(c.status)}</td>
                      <td className="px-5 py-4 text-foreground font-bold">{c.leadsCount} leads</td>
                      <td className="px-5 py-4">{c.emailsSentCount} sent</td>
                      <td className="px-5 py-4">
                        <span className="font-bold text-foreground">{c.repliedCount} ({replyRate}%)</span>
                      </td>
                      <td className="px-5 py-4 text-right flex justify-end gap-1.5">
                        <button
                          onClick={() => handleStatusToggle(c)}
                          disabled={c.status === 'Completed'}
                          className="p-2 border border-card-border hover:bg-muted rounded-lg text-primary disabled:opacity-30"
                          title={c.status === 'Active' ? 'Pause' : 'Activate'}
                        >
                          {c.status === 'Active' ? <PauseCircle size={12} /> : <PlayCircle size={12} />}
                        </button>
                        <button
                          onClick={() => navigate(`/campaigns/${c._id}`)}
                          className="p-2 border border-card-border hover:bg-muted rounded-lg text-foreground"
                          title="View Details"
                        >
                          <Eye size={12} />
                        </button>
                        <button
                          onClick={() => handleDelete(c._id)}
                          className="p-2 border border-status-lost/25 bg-status-lost/5 rounded-lg text-status-lost hover:bg-status-lost/10"
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default CampaignList;
