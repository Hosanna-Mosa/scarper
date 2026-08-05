import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface CampaignStep {
  _id?: string;
  stepNumber: number;
  subject: string;
  body: string;
  isAiGenerated?: boolean;
  delayMinutes: number;
  conditions?: Record<string, any>;
}

export interface CampaignSchedule {
  mode: 'IMMEDIATE' | 'SCHEDULED' | 'BUSINESS_HOURS';
  scheduledAt?: string;
  recurrence?: 'NONE' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
  timezone?: string;
}

export interface CampaignBusinessHours {
  enabled: boolean;
  days: number[];
  startHour: string;
  endHour: string;
  timezone: string;
}

export interface CampaignRateLimit {
  emailsPerSec: number;
  emailsPerMin: number;
  emailsPerHour: number;
}

export interface CampaignRetryPolicy {
  maxRetries: number;
  retryDelayMinutes: number;
  retryOn: string[];
}

export interface CampaignStopConditions {
  stopOnReply: boolean;
  stopOnBounce: boolean;
  stopOnManualCancel: boolean;
  stopOnWon: boolean;
  stopOnLost: boolean;
  stopOnUnsubscribe: boolean;
}

export interface EmailCampaign {
  _id: string;
  name: string;
  description?: string;
  status: 'DRAFT' | 'SCHEDULED' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  schedule?: CampaignSchedule;
  businessHours?: CampaignBusinessHours;
  rateLimit?: CampaignRateLimit;
  retryPolicy?: CampaignRetryPolicy;
  stopConditions?: CampaignStopConditions;
  steps: CampaignStep[];
  leadsCount: number;
  queuedCount: number;
  sentCount: number;
  failedCount: number;
  retryCount: number;
  repliedCount: number;
  bouncedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignQueueItem {
  _id: string;
  campaignId: any;
  leadId: any;
  stepNumber: number;
  status: 'queued' | 'waiting' | 'processing' | 'sending' | 'sent' | 'failed' | 'cancelled' | 'retrying';
  scheduledFor: string;
  recipientEmail: string;
  subject: string;
  body: string;
  retriesCount: number;
  lastError?: string;
}

export interface CampaignAnalytics {
  totalCampaigns: number;
  running: number;
  scheduled: number;
  completed: number;
  failed: number;
  paused: number;
  todaySends: number;
  emailsWaiting: number;
  retryCount: number;
  avgDeliveryTimeMs: number;
}

export const useCampaignAutomation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch Analytics
  const getAnalytics = useCallback(async (): Promise<CampaignAnalytics | null> => {
    try {
      const res: any = await apiClient.get('/campaigns/analytics');
      if (res.success) return res.data;
      return null;
    } catch (err: any) {
      console.error('Failed to fetch campaign analytics', err);
      return null;
    }
  }, []);

  // Fetch Campaigns
  const getCampaigns = useCallback(async (params?: Record<string, any>): Promise<EmailCampaign[]> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/campaigns', { params });
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch campaigns');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Create Campaign
  const createCampaign = async (payload: Partial<EmailCampaign>): Promise<EmailCampaign> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.post('/campaigns', payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Failed to create campaign');
    } catch (err: any) {
      setError(err.message || 'Create campaign error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Update Campaign
  const updateCampaign = async (id: string, payload: Partial<EmailCampaign>): Promise<EmailCampaign> => {
    setLoading(true);
    try {
      const res: any = await apiClient.put(`/campaigns/${id}`, payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Failed to update campaign');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Delete Campaign
  const deleteCampaign = async (id: string): Promise<boolean> => {
    setLoading(true);
    try {
      const res: any = await apiClient.delete(`/campaigns/${id}`);
      if (res.success) return true;
      throw new Error(res.message || 'Failed to delete campaign');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Enroll Leads
  const enrollLeads = async (campaignId: string, leadIds: string[] = []) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/campaigns/${campaignId}/enroll`, { leadIds });
      if (res.success) return res.data;
      throw new Error(res.message || 'Enrollment failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Pause / Resume / Cancel Actions
  const pauseCampaign = async (id: string) => {
    const res: any = await apiClient.post(`/campaigns/${id}/pause`);
    if (res.success) return res.data;
    throw new Error(res.message || 'Failed to pause campaign');
  };

  const resumeCampaign = async (id: string) => {
    const res: any = await apiClient.post(`/campaigns/${id}/resume`);
    if (res.success) return res.data;
    throw new Error(res.message || 'Failed to resume campaign');
  };

  const cancelCampaign = async (id: string) => {
    const res: any = await apiClient.post(`/campaigns/${id}/cancel`);
    if (res.success) return res.data;
    throw new Error(res.message || 'Failed to cancel campaign');
  };

  // Fetch Queue Items
  const getQueue = useCallback(async (params?: Record<string, any>): Promise<CampaignQueueItem[]> => {
    try {
      const res: any = await apiClient.get('/campaigns/queue', { params });
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      return [];
    }
  }, []);

  // Fetch Logs & Timeline
  const getTimeline = useCallback(async (campaignId: string) => {
    try {
      const res: any = await apiClient.get(`/campaigns/${campaignId}/timeline`);
      if (res.success) return res.data || [];
      return [];
    } catch (err) {
      return [];
    }
  }, []);

  const getLogs = useCallback(async (campaignId: string) => {
    try {
      const res: any = await apiClient.get(`/campaigns/${campaignId}/logs`);
      if (res.success) return res.data || [];
      return [];
    } catch (err) {
      return [];
    }
  }, []);

  return {
    loading,
    error,
    getAnalytics,
    getCampaigns,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    enrollLeads,
    pauseCampaign,
    resumeCampaign,
    cancelCampaign,
    getQueue,
    getTimeline,
    getLogs
  };
};
