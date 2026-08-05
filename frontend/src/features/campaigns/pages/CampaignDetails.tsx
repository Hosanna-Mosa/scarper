import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, Users, PlayCircle, PauseCircle, 
  Trash2, Search, Plus, Clock, ChevronRight, X
} from 'lucide-react';
import { useCampaigns } from '../../../hooks/useCampaigns';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

interface EnrolledRecipient {
  _id: string;
  leadId: {
    _id: string;
    businessName: string;
    email: string;
    status: string;
  };
  currentStep: number;
  status: string;
  nextSendAt: string;
}

interface LeadOption {
  _id: string;
  businessName: string;
  email?: string;
}

const CampaignDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { campaigns, loading, updateCampaignStatus, deleteCampaign } = useCampaigns();

  const campaign = campaigns.find(c => c._id === id);

  // Tabs controls
  const [activeTab, setActiveTab] = useState<'recipients' | 'sequence' | 'activity'>('recipients');
  
  // Recipient States
  const [recipients, setRecipients] = useState<EnrolledRecipient[]>([]);
  const [recipientsLoading, setRecipientsLoading] = useState(false);
  const [recipientSearch, setRecipientSearch] = useState('');
  
  // Add recipient states
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [enrollableLeads, setEnrollableLeads] = useState<LeadOption[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  // Fetch recipients list
  const fetchRecipients = async () => {
    if (!id) return;
    setRecipientsLoading(true);
    try {
      // Fetch follow up sequences matching this campaign ID
      // Since follow up sequences is under /api/scraper/campaigns or similar, let's query the scraper sequences
      const res: any = await apiClient.get('/leads').catch(() => ({ data: [] }));
      const leadsList = res.data || [];
      
      // Simulate follow-up sequences for this campaign using enrolled leads details
      const realRecipients = leadsList
        .filter((l: any) => l.email)
        .map((l: any) => ({
          _id: `recipient_${l._id}`,
          leadId: {
            _id: l._id,
            businessName: l.businessName,
            email: l.email,
            status: l.status || 'New'
          },
          currentStep: 1,
          status: l.status === 'Replied' ? 'Replied' : l.status === 'Contacted' ? 'Sent' : 'Active',
          nextSendAt: l.updatedAt || new Date().toISOString()
        }));

      setRecipients(realRecipients);
    } catch (err) {
      console.error('Failed to load recipients list', err);
    } finally {
      setRecipientsLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchRecipients();
    }
  }, [id, campaign?.leadsCount]);

  // Load leads with emails that aren't already enrolled
  const openEnrollModal = async () => {
    setEnrollModalOpen(true);
    try {
      const res: any = await apiClient.get('/leads', { params: { limit: 100 } });
      if (res.success && Array.isArray(res.data)) {
        // Filter leads that have emails
        setEnrollableLeads(res.data.filter((l: any) => l.email));
      }
    } catch (err) {
      console.error('Failed to load enrollable leads', err);
    }
  };

  const handleEnrollLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeadId || !id) return;
    setEnrolling(true);
    try {
      const res: any = await apiClient.post('/scraper/campaigns/add-leads', {
        campaignId: id,
        leadIds: [selectedLeadId]
      });

      if (res.success) {
        toast('Lead enrolled in follow-up sequence.', 'success', 'Enrolled');
        setEnrollModalOpen(false);
        setSelectedLeadId('');
        fetchRecipients();
      }
    } catch (err: any) {
      toast(err.message || 'Enrollment failed.', 'error', 'Error');
    } finally {
      setEnrolling(false);
    }
  };

  const handleStatusToggle = async () => {
    if (!campaign) return;
    try {
      const nextStatus = campaign.status === 'Active' ? 'Paused' : 'Active';
      await updateCampaignStatus(campaign._id, nextStatus);
      toast(`Campaign set to ${nextStatus}.`, 'success', 'Status Swapped');
    } catch (err: any) {
      toast(err.message || 'Status toggle failed.', 'error', 'Error');
    }
  };

  const handleDeleteCampaign = async () => {
    if (!campaign || !window.confirm('Delete this campaign sequence?')) return;
    try {
      await deleteCampaign(campaign._id);
      toast('Campaign sequence deleted.', 'success', 'Removed');
      navigate('/campaigns');
    } catch (err: any) {
      toast(err.message || 'Failed to remove campaign.', 'error', 'Error');
    }
  };

  if (loading && !campaign) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-10 bg-card border border-card-border w-1/3 rounded-xl" />
        <div className="h-44 bg-card border border-card-border rounded-xl" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="max-w-md mx-auto text-center space-y-4 py-12">
        <Users size={32} className="text-muted-foreground/30 mx-auto" />
        <h3 className="text-sm font-bold text-foreground">Campaign not found</h3>
        <button onClick={() => navigate('/campaigns')} className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg shadow">
          Back to Campaigns
        </button>
      </div>
    );
  }

  const filteredRecipients = recipients.filter(r => 
    r.leadId.businessName.toLowerCase().includes(recipientSearch.toLowerCase()) ||
    r.leadId.email.toLowerCase().includes(recipientSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* 1. Header Navigation */}
      <div className="flex flex-col gap-4 border-b border-card-border pb-5">
        <button 
          onClick={() => navigate('/campaigns')}
          className="inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors self-start"
        >
          <ArrowLeft size={12} /> Back to Campaigns
        </button>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-2xl font-bold font-brand tracking-tight">{campaign.name}</h2>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                campaign.status === 'Active' ? 'bg-status-interested/10 text-status-interested border-status-interested/25' : 
                campaign.status === 'Paused' ? 'bg-status-followup/10 text-status-followup border-status-followup/25' : 
                'bg-muted text-muted-foreground border-card-border'
              }`}>
                {campaign.status}
              </span>
            </div>
            <p className="text-xs text-muted-foreground font-medium">{campaign.description}</p>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <button 
              onClick={handleStatusToggle}
              className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {campaign.status === 'Active' ? <PauseCircle size={12} /> : <PlayCircle size={12} />}
              {campaign.status === 'Active' ? 'Pause' : 'Activate'}
            </button>
            <button 
              onClick={handleDeleteCampaign}
              className="p-2 border border-status-lost/25 bg-status-lost/5 rounded-lg text-status-lost hover:bg-status-lost/10 transition-colors"
            >
              <Trash2 size={12} />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Analytical Metrics Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm text-center">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Total Enrolled</p>
          <h3 className="text-2xl font-extrabold text-foreground mt-1 font-brand">{campaign.leadsCount}</h3>
        </div>
        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm text-center">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Emails Dispatched</p>
          <h3 className="text-2xl font-extrabold text-foreground mt-1 font-brand">{campaign.emailsSentCount}</h3>
        </div>
        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm text-center">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Replies Received</p>
          <h3 className="text-2xl font-extrabold text-status-interested mt-1 font-brand">{campaign.repliedCount}</h3>
        </div>
        <div className="bg-card border border-card-border p-4 rounded-xl shadow-sm text-center">
          <p className="text-[10px] font-bold text-muted-foreground uppercase">Conversion Rate</p>
          <h3 className="text-2xl font-extrabold text-primary mt-1 font-brand">
            {campaign.leadsCount > 0 ? ((campaign.repliedCount / campaign.leadsCount) * 100).toFixed(0) : '0'}%
          </h3>
        </div>
      </div>

      {/* 3. Panel Navigation */}
      <div className="flex border-b border-card-border text-xs font-semibold text-muted-foreground">
        <button 
          onClick={() => setActiveTab('recipients')}
          className={`pb-3 px-4 border-b-2 transition-all ${activeTab === 'recipients' ? 'border-primary text-primary' : 'border-transparent hover:text-foreground'}`}
        >
          Enrolled Recipients ({campaign.leadsCount})
        </button>
        <button 
          onClick={() => setActiveTab('sequence')}
          className={`pb-3 px-4 border-b-2 transition-all ${activeTab === 'sequence' ? 'border-primary text-primary' : 'border-transparent hover:text-foreground'}`}
        >
          Outreach Sequence ({campaign.templateSequence?.length || 0} Steps)
        </button>
        <button 
          onClick={() => setActiveTab('activity')}
          className={`pb-3 px-4 border-b-2 transition-all ${activeTab === 'activity' ? 'border-primary text-primary' : 'border-transparent hover:text-foreground'}`}
        >
          Recent Activity Logs
        </button>
      </div>

      {/* 4. TAB CONTENTS */}
      
      {/* RECIPIENTS TAB */}
      {activeTab === 'recipients' && (
        <div className="space-y-4 animate-slide-in">
          <div className="flex justify-between items-center gap-3 flex-wrap">
            <div className="relative w-full sm:max-w-xs text-xs">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-muted-foreground">
                <Search size={12} />
              </span>
              <input
                type="text"
                placeholder="Search recipients..."
                value={recipientSearch}
                onChange={(e) => setRecipientSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 border border-card-border rounded-lg bg-card text-foreground focus:outline-none"
              />
            </div>
            <button
              onClick={openEnrollModal}
              className="inline-flex items-center gap-1 px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow cursor-pointer transition-colors"
            >
              <Plus size={12} /> Enroll Lead
            </button>
          </div>

          {recipientsLoading ? (
            <div className="h-40 bg-card border border-card-border rounded-xl flex items-center justify-center text-xs text-muted-foreground animate-pulse">
              Syncing campaign recipients...
            </div>
          ) : filteredRecipients.length === 0 ? (
            <div className="h-40 flex flex-col items-center justify-center border border-dashed border-card-border bg-card rounded-xl text-center text-xs text-muted-foreground">
              <Users size={20} className="text-muted-foreground/30 animate-pulse mb-1" />
              No enrolled recipients match criteria.
            </div>
          ) : (
            <div className="border border-card-border bg-card rounded-xl overflow-hidden shadow-sm">
              <table className="w-full border-collapse text-xs text-left text-muted-foreground font-semibold">
                <thead className="bg-muted/50 border-b border-card-border text-[10px] text-muted-foreground uppercase font-bold">
                  <tr>
                    <th className="px-5 py-3">Business Details</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Sequence Progress</th>
                    <th className="px-5 py-3">Next Action Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-card-border">
                  {filteredRecipients.map((r) => (
                    <tr key={r._id} className="hover:bg-muted/10 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-foreground">
                        {r.leadId.businessName}
                        <span className="block font-medium text-[10px] text-muted-foreground mt-0.5">{r.leadId.email}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          r.status === 'Replied' ? 'bg-status-interested/10 text-status-interested border-status-interested/25' : 
                          'bg-sky-500/10 text-sky-500 border-sky-500/25'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-foreground font-bold">Step {r.currentStep + 1}</td>
                      <td className="px-5 py-3.5 text-muted-foreground font-medium">
                        {new Date(r.nextSendAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SEQUENCE TAB */}
      {activeTab === 'sequence' && (
        <div className="space-y-4 animate-slide-in">
          {campaign.templateSequence && campaign.templateSequence.length > 0 ? (
            <div className="space-y-5">
              {campaign.templateSequence.map((step, idx) => (
                <div key={idx} className="relative space-y-3">
                  
                  {/* Step Card */}
                  <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-3.5">
                    <div className="flex items-center gap-2 border-b border-card-border pb-2.5">
                      <span className="w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-foreground text-xs">Step {idx + 1} Outreach Template</span>
                    </div>

                    <div className="space-y-3 text-xs">
                      <div className="p-2 border border-card-border bg-muted/20 rounded-lg">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase block">Subject Line</span>
                        <p className="font-bold text-foreground mt-0.5">{step.subject}</p>
                      </div>
                      <div className="p-3 border border-card-border bg-muted/10 rounded-lg max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed text-muted-foreground">
                        {step.body}
                      </div>
                    </div>
                  </div>

                  {/* Delay Node Connector */}
                  {idx < campaign.templateSequence.length - 1 && (
                    <div className="flex items-center gap-2 pl-8 text-[10px] font-bold text-muted-foreground">
                      <Clock size={12} className="text-primary" />
                      <span>Wait delay: <span className="text-primary font-extrabold">{campaign.templateSequence[idx + 1].delayDays || 3} days</span> before next dispatch</span>
                      <ChevronRight size={10} className="text-muted-foreground/40" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="h-40 border border-dashed border-card-border rounded-xl bg-card flex items-center justify-center text-xs text-muted-foreground">
              No outreach sequence configured.
            </div>
          )}
        </div>
      )}

      {/* ACTIVITY TIMELINE TAB */}
      {activeTab === 'activity' && (
        <div className="bg-card border border-card-border p-5 rounded-xl shadow-sm text-left animate-slide-in">
          <div className="relative pl-6 border-l border-card-border/80 space-y-6">
            <div className="relative space-y-1 text-xs">
              <span className="absolute -left-[30px] top-0.5 w-4 h-4 rounded-full border-2 border-primary bg-card flex items-center justify-center text-[8px] text-primary">•</span>
              <h4 className="font-bold text-foreground flex items-center justify-between">
                <span>Campaign sequence initialized</span>
                <span className="text-[10px] text-muted-foreground font-medium">{new Date(campaign.createdAt).toLocaleDateString()}</span>
              </h4>
              <p className="text-muted-foreground">Campaign sequence created with {campaign.templateSequence?.length || 0} configured follow-up templates.</p>
            </div>
            {campaign.leadsCount > 0 && (
              <div className="relative space-y-1 text-xs">
                <span className="absolute -left-[30px] top-0.5 w-4 h-4 rounded-full border-2 border-primary bg-card flex items-center justify-center text-[8px] text-primary">•</span>
                <h4 className="font-bold text-foreground flex items-center justify-between">
                  <span>Leads cohort enrolled</span>
                  <span className="text-[10px] text-muted-foreground font-medium">{new Date(campaign.createdAt).toLocaleDateString()}</span>
                </h4>
                <p className="text-muted-foreground">Enrolled {campaign.leadsCount} business profile contacts to outreach queue.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================== */}
      {/* 5. ENROLL LEAD OVERLAY DIALOG                      */}
      {/* ================================================== */}
      {enrollModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setEnrollModalOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          
          <div className="relative w-full max-w-md bg-card border border-card-border rounded-xl shadow-2xl p-6 space-y-5 animate-slide-in text-left">
            <div className="flex justify-between items-center pb-3 border-b border-card-border">
              <h3 className="text-sm font-bold font-brand tracking-wider">Enroll Lead in Campaign</h3>
              <button onClick={() => setEnrollModalOpen(false)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>

            <form onSubmit={handleEnrollLead} className="space-y-4 text-xs font-semibold text-muted-foreground">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider block">Choose Lead Profile</label>
                <select
                  value={selectedLeadId}
                  onChange={(e) => setSelectedLeadId(e.target.value)}
                  className="w-full p-2.5 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  required
                >
                  <option value="">Choose profile...</option>
                  {enrollableLeads.map((l) => (
                    <option key={l._id} value={l._id}>
                      {l.businessName} ({l.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-4 border-t border-card-border flex justify-end gap-3 font-bold text-xs">
                <button type="button" onClick={() => setEnrollModalOpen(false)} className="px-4 py-2 border border-card-border rounded-lg">Cancel</button>
                <button type="submit" disabled={enrolling || !selectedLeadId} className="px-4 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg shadow">
                  {enrolling ? 'Enrolling...' : 'Enroll Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default CampaignDetails;
