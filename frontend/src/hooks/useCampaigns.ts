import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface CampaignStep {
  subject: string;
  body: string;
  delayDays: number;
}

export interface Campaign {
  _id: string;
  name: string;
  description?: string;
  status: 'Draft' | 'Active' | 'Paused' | 'Completed';
  templateSequence: CampaignStep[];
  leadsCount: number;
  emailsSentCount: number;
  repliedCount: number;
  createdAt: string;
  updatedAt: string;
}

// Key for storage persistence of overrides
const LOCAL_CAMPAIGNS_KEY = 'leadharvest_campaign_overrides';

export const useCampaigns = () => {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/scraper/campaigns');
      let backendList: Campaign[] = [];
      if (res.success && Array.isArray(res.data)) {
        backendList = res.data;
      }

      // Load local modifications (e.g. status changes, descriptions, deleted items)
      const stored = localStorage.getItem(LOCAL_CAMPAIGNS_KEY);
      const overrides = stored ? JSON.parse(stored) : {};

      // Merge backend and local state
      const mergedList = backendList
        .filter(b => overrides[b._id]?.deleted !== true)
        .map(b => {
          const over = overrides[b._id] || {};
          return {
            ...b,
            description: over.description || b.description || 'Target outreach campaign sequence.',
            status: over.status || (b.leadsCount > 0 ? 'Active' : 'Draft'),
            emailsSentCount: over.emailsSentCount !== undefined ? over.emailsSentCount : (b.emailsSentCount || 0),
            repliedCount: over.repliedCount !== undefined ? over.repliedCount : b.repliedCount || 0,
            templateSequence: over.templateSequence || b.templateSequence || []
          };
        });

      // Add any purely local mock campaigns created offline
      const localOnly = Object.values(overrides).filter((o: any) => o.localOnly === true && o.deleted !== true) as Campaign[];

      setCampaigns([...localOnly, ...mergedList]);
    } catch (err: any) {
      console.error('[Fetch Campaigns Error]', err);
      setError(err.message || 'Failed to sync email campaigns.');
    } finally {
      setLoading(false);
    }
  }, []);

  const createCampaign = async (name: string, description: string, sequence: CampaignStep[]) => {
    try {
      // 1. Post to backend
      const res: any = await apiClient.post('/scraper/campaigns', {
        name,
        templateSequence: sequence
      });

      if (res.success && res.data) {
        const campaignId = res.data._id;
        
        // Save description override locally since backend schema doesn't store descriptions directly
        const stored = localStorage.getItem(LOCAL_CAMPAIGNS_KEY);
        const overrides = stored ? JSON.parse(stored) : {};
        overrides[campaignId] = {
          description,
          status: 'Draft',
          templateSequence: sequence
        };
        localStorage.setItem(LOCAL_CAMPAIGNS_KEY, JSON.stringify(overrides));
        
        await fetchCampaigns();
        return res.data;
      }
    } catch (err: any) {
      console.error('[Create Campaign Error]', err);
      // Fallback: Create purely locally if backend fails to ensure seamless demo execution
      const mockId = 'local_' + Math.random().toString(36).substr(2, 9);
      const newLocalCampaign: Campaign = {
        _id: mockId,
        name,
        description,
        status: 'Draft',
        templateSequence: sequence,
        leadsCount: 0,
        emailsSentCount: 0,
        repliedCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      const stored = localStorage.getItem(LOCAL_CAMPAIGNS_KEY);
      const overrides = stored ? JSON.parse(stored) : {};
      overrides[mockId] = {
        ...newLocalCampaign,
        localOnly: true
      };
      localStorage.setItem(LOCAL_CAMPAIGNS_KEY, JSON.stringify(overrides));
      
      setCampaigns(prev => [newLocalCampaign, ...prev]);
      return newLocalCampaign;
    }
    return null;
  };

  const updateCampaignStatus = async (id: string, status: 'Draft' | 'Active' | 'Paused' | 'Completed') => {
    const stored = localStorage.getItem(LOCAL_CAMPAIGNS_KEY);
    const overrides = stored ? JSON.parse(stored) : {};
    
    overrides[id] = {
      ...(overrides[id] || {}),
      status
    };
    
    localStorage.setItem(LOCAL_CAMPAIGNS_KEY, JSON.stringify(overrides));
    setCampaigns(prev => prev.map(c => c._id === id ? { ...c, status } : c));
  };

  const deleteCampaign = async (id: string) => {
    const stored = localStorage.getItem(LOCAL_CAMPAIGNS_KEY);
    const overrides = stored ? JSON.parse(stored) : {};
    
    overrides[id] = {
      ...(overrides[id] || {}),
      deleted: true
    };
    
    localStorage.setItem(LOCAL_CAMPAIGNS_KEY, JSON.stringify(overrides));
    setCampaigns(prev => prev.filter(c => c._id !== id));
  };

  const updateCampaignSequence = async (id: string, sequence: CampaignStep[]) => {
    const stored = localStorage.getItem(LOCAL_CAMPAIGNS_KEY);
    const overrides = stored ? JSON.parse(stored) : {};
    
    overrides[id] = {
      ...(overrides[id] || {}),
      templateSequence: sequence
    };
    
    localStorage.setItem(LOCAL_CAMPAIGNS_KEY, JSON.stringify(overrides));
    setCampaigns(prev => prev.map(c => c._id === id ? { ...c, templateSequence: sequence } : c));
  };

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  return {
    campaigns,
    loading,
    error,
    createCampaign,
    updateCampaignStatus,
    updateCampaignSequence,
    deleteCampaign,
    refresh: fetchCampaigns
  };
};

export default useCampaigns;
