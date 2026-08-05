import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface DashboardMetrics {
  totalLeads: number;
  todayLeads: number;
  weekLeads: number;
  monthLeads: number;
  unimportedLeads?: number;
  storageRoomPending?: number;
  storageRoomProcessing?: number;
  duplicatesSkipped?: number;
  emailsSent?: number;
  emailsNotSent?: number;
}

export interface LeadActivityLog {
  _id: string;
  businessName: string;
  category: string;
  source: string;
  rating?: number;
  createdAt: string;
}

export interface ScraperJob {
  _id: string;
  name: string;
  provider: string;
  status: 'running' | 'completed' | 'failed';
  leadsScraped: number;
  createdAt: string;
  lastRunTime?: string;
}

export interface DashboardData {
  metrics: DashboardMetrics;
  availablePipelines?: string[];
  selectedPipelineId?: string;
  modules7Breakdown?: {
    m1StorageRoomPending: number;
    m2CrmImported: number;
    m3EmailDiscovered: number;
    m4WebsitesAudited: number;
    m5AiScored: number;
    m6AiDraftsGenerated: number;
    m7SmtpQueued: number;
    m8NoEmailLeads?: number;
    m7EmailsSent?: number;
    m10DuplicatesSkipped?: number;
  };
  statusBreakdown: Record<string, number>;
  categoryBreakdown: Record<string, number>;
  sourceBreakdown: Record<string, number>;
  recentlyAdded: LeadActivityLog[];
  scraperJobs: ScraperJob[];
  systemStatus: {
    api: 'online' | 'offline';
    database: 'online' | 'offline';
    aiService: 'online' | 'offline';
    emailService: 'online' | 'offline';
  };
}

export const useDashboard = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPipelineId, setSelectedPipelineId] = useState<string>('ALL');

  const fetchDashboardData = useCallback(async (pipelineId?: string) => {
    setLoading(true);
    setError(null);
    const targetPipeline = pipelineId !== undefined ? pipelineId : selectedPipelineId;
    try {
      const [dashRes, jobsRes]: any = await Promise.all([
        apiClient.get('/dashboard', { params: { pipelineId: targetPipeline } }),
        apiClient.get('/scraper/history/jobs').catch(() => ({ data: [] }))
      ]);

      const metrics = dashRes?.data?.metrics || {
        totalLeads: 0,
        todayLeads: 0,
        weekLeads: 0,
        monthLeads: 0
      };

      const modules7Breakdown = dashRes?.data?.modules7Breakdown || {
        m1StorageRoomPending: 0,
        m2CrmImported: 0,
        m3EmailDiscovered: 0,
        m4WebsitesAudited: 0,
        m5AiScored: 0,
        m6AiDraftsGenerated: 0,
        m7SmtpQueued: 0
      };

      const statusBreakdown = dashRes?.data?.statusBreakdown || {};
      const categoryBreakdown = dashRes?.data?.categoryBreakdown || {};
      const sourceBreakdown = dashRes?.data?.sourceBreakdown || {};
      const recentlyAdded = dashRes?.data?.recentlyAdded || [];
      const scraperJobs = jobsRes?.data || [];

      setData({
        metrics,
        availablePipelines: dashRes?.data?.availablePipelines || [],
        selectedPipelineId: dashRes?.data?.selectedPipelineId || targetPipeline,
        modules7Breakdown,
        statusBreakdown,
        categoryBreakdown,
        sourceBreakdown,
        recentlyAdded,
        scraperJobs,
        systemStatus: dashRes?.data?.systemStatus || {
          api: 'online',
          database: 'online',
          aiService: 'online',
          emailService: 'online'
        }
      });
    } catch (err: any) {
      console.error('[Dashboard Fetch Error]', err);
      setError(err.message || 'Failed to retrieve dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, [selectedPipelineId]);

  useEffect(() => {
    fetchDashboardData(selectedPipelineId);
  }, [fetchDashboardData, selectedPipelineId]);

  return {
    data,
    loading,
    error,
    selectedPipelineId,
    setSelectedPipelineId,
    refresh: fetchDashboardData
  };
};
export default useDashboard;
