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

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Query GET /api/dashboard and GET /api/scraper/history/jobs
      const [dashRes, jobsRes]: any = await Promise.all([
        apiClient.get('/dashboard'),
        apiClient.get('/scraper/history/jobs').catch(() => ({ data: [] }))
      ]);

      const metrics = dashRes?.data?.metrics || {
        totalLeads: 0,
        todayLeads: 0,
        weekLeads: 0,
        monthLeads: 0
      };

      const statusBreakdown = dashRes?.data?.statusBreakdown || {};
      const categoryBreakdown = dashRes?.data?.categoryBreakdown || {};
      const sourceBreakdown = dashRes?.data?.sourceBreakdown || {};
      const recentlyAdded = dashRes?.data?.recentlyAdded || [];
      const scraperJobs = jobsRes?.data || [];

      setData({
        metrics,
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
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  return {
    data,
    loading,
    error,
    refresh: fetchDashboardData
  };
};
export default useDashboard;
