import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface AutonomousStatusData {
  hasRun: boolean;
  executionId?: string;
  status: 'idle' | 'running' | 'completed' | 'failed';
  currentStep?: string;
  startedAt?: string;
  finishedAt?: string;
  durationMs?: number;
  errorDetails?: string;
  outputs?: {
    keyword?: string;
    location?: string;
    campaignName?: string;
    maxResults?: number;
    autoSend?: boolean;
    minAiScore?: number;
    stepProgress?: {
      scraping: 'pending' | 'running' | 'completed' | 'failed';
      import: 'pending' | 'running' | 'completed' | 'failed';
      emailDiscovery: 'pending' | 'running' | 'completed' | 'failed';
      websiteAudit: 'pending' | 'running' | 'completed' | 'failed';
      aiScore: 'pending' | 'running' | 'completed' | 'failed';
      aiEmail: 'pending' | 'running' | 'completed' | 'failed';
      smtp: 'pending' | 'running' | 'completed' | 'failed';
    };
    scrapedCount?: number;
    importedCount?: number;
    duplicatesCount?: number;
    emailsFoundCount?: number;
    auditedCount?: number;
    qualifiedCount?: number;
    emailsGeneratedCount?: number;
    emailsSentCount?: number;
    failuresCount?: number;
    skippedCount?: number;
    percentComplete?: number;
  };
}

export const useAutonomousStatus = () => {
  const [data, setData] = useState<AutonomousStatusData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchStatus = useCallback(async () => {
    try {
      const res: any = await apiClient.get('/automation/workflows/autonomous-prospecting/status');
      if (res.success) {
        setData(res.data);
      }
    } catch (err) {
      console.error('[Fetch Autonomous Status Error]', err);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Poll status every 3 seconds if status is running
  useEffect(() => {
    let interval: any = null;
    if (data?.status === 'running') {
      interval = setInterval(() => {
        fetchStatus();
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [data?.status, fetchStatus]);

  return {
    statusData: data,
    loading,
    refreshStatus: fetchStatus,
    startAutomation: async (payload: { keyword: string; location: string; maxResults?: number; campaignName?: string; autoSend?: boolean; minAiScore?: number }) => {
      setLoading(true);
      try {
        const res: any = await apiClient.post('/automation/workflows/autonomous-prospecting', payload);
        await fetchStatus();
        return res;
      } finally {
        setLoading(false);
      }
    }
  };
};

export default useAutonomousStatus;
