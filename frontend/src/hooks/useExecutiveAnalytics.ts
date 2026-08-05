import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface ExecutiveKPIs {
  totalLeads: number;
  qualifiedLeads: number;
  hotLeads: number;
  coldLeads: number;
  dealsWon: number;
  dealsLost: number;
  pipelineValue: number;
  forecastValue: number;
  revenue: number;
  emailsSent: number;
  replyRate: number;
  meetingsScheduled: number;
  aiEmailsGenerated: number;
  workflowExecutions: number;
  automationSuccessRate: number;
}

export interface ExecutiveAnalyticsData {
  kpis: ExecutiveKPIs;
  leadSources: {
    GoogleMaps: number;
    JustDial: number;
    ManualImport: number;
  };
  leadFunnel: Array<{ stage: string; count: number }>;
  aiScores: {
    HOT: number;
    WARM: number;
    COLD: number;
  };
  revenueTrajectory: Array<{ month: string; revenue: number }>;
}

export const useExecutiveAnalytics = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch Dashboard Analytics
  const getDashboardAnalytics = useCallback(async (timeframe = '30d'): Promise<ExecutiveAnalyticsData | null> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/analytics/dashboard', { params: { timeframe } });
      if (res.success) return res.data;
      return null;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch executive analytics');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Download Report
  const downloadReport = async (format: 'csv' | 'json' = 'csv') => {
    try {
      const backendUrl = import.meta.env.VITE_API_URL || '/api';
      console.log('Exporting executive report via:', backendUrl);
      if (format === 'csv') {
        const res: any = await apiClient.get('/analytics/reports', { params: { format: 'csv' }, responseType: 'text' });
        const blob = new Blob([res], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'leadharvest_executive_report.csv';
        a.click();
      } else {
        const res: any = await apiClient.get('/analytics/reports', { params: { format: 'json' } });
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'leadharvest_executive_report.json';
        a.click();
      }
    } catch (err: any) {
      throw err;
    }
  };

  return {
    loading,
    error,
    getDashboardAnalytics,
    downloadReport
  };
};
