import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface Stage {
  _id: string;
  name: string;
  order: number;
  probability: number;
}

export interface Pipeline {
  _id: string;
  name: string;
  isDefault: boolean;
  stages: Stage[];
}

export interface Deal {
  _id: string;
  dealName: string;
  leadId?: any;
  company: string;
  contactName: string;
  contactEmail: string;
  value: number;
  currency: string;
  probability: number;
  expectedCloseDate: string;
  owner: string;
  pipelineId: string;
  stageName: string;
  status: 'OPEN' | 'WON' | 'LOST';
  tags: string[];
  notes?: string;
  aiOpportunityScore: 'HOT' | 'WARM' | 'COLD';
  aiNextBestAction: string;
  createdAt: string;
}

export interface Task {
  _id: string;
  title: string;
  dealId?: any;
  leadId?: any;
  type: 'Call' | 'Meeting' | 'Email' | 'Reminder' | 'Follow-up';
  priority: 'High' | 'Medium' | 'Low';
  status: 'PENDING' | 'COMPLETED';
  dueDate: string;
  assignedTo: string;
}

export interface Meeting {
  _id: string;
  title: string;
  dealId?: any;
  leadId?: any;
  date: string;
  time: string;
  duration: string;
  participants: string[];
  meetingLink: string;
  notes?: string;
  outcome?: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
}

export interface DealAnalytics {
  totalDeals: number;
  openDeals: number;
  wonDeals: number;
  lostDeals: number;
  pipelineValue: number;
  forecastValue: number;
  wonRevenue: number;
  lostRevenue: number;
  winRate: number;
  avgDealSize: number;
  totalTasks: number;
  pendingTasks: number;
  totalMeetings: number;
  scheduledMeetings: number;
}

export const useDealManagement = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch Analytics
  const getAnalytics = useCallback(async (): Promise<DealAnalytics | null> => {
    try {
      const res: any = await apiClient.get('/deals/analytics');
      if (res.success) return res.data;
      return null;
    } catch (err) {
      return null;
    }
  }, []);

  // Fetch Pipelines
  const getPipelines = useCallback(async (): Promise<Pipeline[]> => {
    try {
      const res: any = await apiClient.get('/deals/pipelines');
      if (res.success) return res.data || [];
      return [];
    } catch (err) {
      return [];
    }
  }, []);

  // Fetch Deals
  const getDeals = useCallback(async (params?: Record<string, any>): Promise<Deal[]> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/deals', { params });
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch deals');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Create Deal
  const createDeal = async (payload: Partial<Deal>) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/deals', payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Create deal failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Move Deal Stage
  const updateDealStage = async (dealId: string, stageName: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.put(`/deals/${dealId}/stage`, { stageName });
      if (res.success) return res.data;
      throw new Error(res.message || 'Stage update failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Fetch Tasks
  const getTasks = useCallback(async (): Promise<Task[]> => {
    try {
      const res: any = await apiClient.get('/deals/tasks');
      if (res.success) return res.data || [];
      return [];
    } catch (err) {
      return [];
    }
  }, []);

  // Create Task
  const createTask = async (payload: Partial<Task>) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/deals/tasks', payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Create task failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Fetch Meetings
  const getMeetings = useCallback(async (): Promise<Meeting[]> => {
    try {
      const res: any = await apiClient.get('/deals/meetings');
      if (res.success) return res.data || [];
      return [];
    } catch (err) {
      return [];
    }
  }, []);

  // Create Meeting
  const createMeeting = async (payload: Partial<Meeting>) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/deals/meetings', payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Create meeting failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    getAnalytics,
    getPipelines,
    getDeals,
    createDeal,
    updateDealStage,
    getTasks,
    createTask,
    getMeetings,
    createMeeting
  };
};
