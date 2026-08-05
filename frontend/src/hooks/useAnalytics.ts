import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface OverviewMetrics {
  totalLeads: number;
  todayLeads: number;
  weekLeads: number;
  monthLeads: number;
  statusMap: Record<string, number>;
  categoryBreakdown: { _id: string; count: number }[];
  sourceBreakdown: { _id: string; count: number }[];
}

export const useAnalytics = () => {
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [campaignStats, setCampaignStats] = useState({
    totalCampaigns: 0,
    totalSent: 0,
    totalReplies: 0,
    avgReplyRate: 0
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalyticsData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, campaignsRes]: any = await Promise.all([
        apiClient.get('/dashboard'),
        apiClient.get('/scraper/campaigns').catch(() => ({ data: [] }))
      ]);

      if (dashRes.success && dashRes.data) {
        const rawMetrics = dashRes.data.metrics || {
          totalLeads: 0,
          todayLeads: 0,
          weekLeads: 0,
          monthLeads: 0
        };

        const statusMap = dashRes.data.statusBreakdown || {};

        // Convert categoryBreakdown object map to array structure [{ _id, count }]
        const categoryBreakdown = Object.entries(dashRes.data.categoryBreakdown || {}).map(([key, value]) => ({
          _id: key,
          count: Number(value)
        }));

        // Convert sourceBreakdown object map to array structure [{ _id, count }]
        const sourceBreakdown = Object.entries(dashRes.data.sourceBreakdown || {}).map(([key, value]) => ({
          _id: key,
          count: Number(value)
        }));

        setMetrics({
          totalLeads: rawMetrics.totalLeads,
          todayLeads: rawMetrics.todayLeads,
          weekLeads: rawMetrics.weekLeads,
          monthLeads: rawMetrics.monthLeads,
          statusMap,
          categoryBreakdown,
          sourceBreakdown
        });
      }

      // Aggregate campaign statistics
      const campaigns = campaignsRes.data || [];
      const totalCampaigns = campaigns.length;
      let totalSent = 0;
      let totalReplies = 0;

      campaigns.forEach((c: any) => {
        totalSent += c.emailsSentCount || 0;
        totalReplies += c.repliedCount || 0;
      });

      const avgReplyRate = totalSent > 0 ? Math.round((totalReplies / totalSent) * 100) : 0;

      setCampaignStats({
        totalCampaigns,
        totalSent,
        totalReplies,
        avgReplyRate
      });
    } catch (err: any) {
      console.error('[Analytics Fetch Error]', err);
      setError(err.message || 'Failed to compile CRM stats.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalyticsData();
  }, [fetchAnalyticsData]);

  return {
    metrics,
    campaignStats,
    loading,
    error,
    refresh: fetchAnalyticsData
  };
};

export default useAnalytics;
