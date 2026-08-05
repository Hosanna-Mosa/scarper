import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export type EmailSourceType = 'GOOGLE_MAPS' | 'WEBSITE' | 'MANUAL';
export type EmailDiscoveryStatusType = 'PENDING' | 'DISCOVERING' | 'FOUND' | 'NOT_FOUND' | 'FAILED';

export interface EmailDiscoveryMetrics {
  totalLeads: number;
  withEmailTotal: number;
  emailCoveragePercentage: number;
  breakdown: {
    googleMaps: number;
    websiteDiscovered: number;
    manual: number;
  };
  discoveryEngineStatus: {
    pending: number;
    found: number;
    notFound: number;
    failed: number;
  };
}

export interface EmailDiscoveryLogItem {
  url?: string;
  pagesVisited?: string[];
  emailsFound?: string[];
  duration?: number;
  timestamp?: string;
  error?: string;
}

export interface DiscoveryLeadItem {
  _id: string;
  businessName: string;
  website?: string;
  phone?: string;
  email?: string;
  emailSource?: EmailSourceType;
  emailDiscoveryStatus?: EmailDiscoveryStatusType;
  emailDiscoveredAt?: string;
  emailDiscoveryAttempts?: number;
  emailDiscoveryDuration?: number;
  emailDiscoverySourceUrl?: string;
  emailDiscoveryLog?: EmailDiscoveryLogItem[];
  category?: string;
  city?: string;
  source?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface HistoryPagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface EmailDiscoveryHistoryResponse {
  data: DiscoveryLeadItem[];
  pagination: HistoryPagination;
}

export interface BatchRunParams {
  leadIds?: string[];
  retryFailed?: boolean;
  limit?: number;
}

export const useEmailDiscovery = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // GET /api/email-discovery/status
  const getStatus = useCallback(async (): Promise<EmailDiscoveryMetrics | null> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/email-discovery/status');
      return res.data;
    } catch (err: any) {
      const msg = err.message || 'Failed to fetch discovery status metrics';
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // GET /api/email-discovery/history
  const getHistory = useCallback(async (params: { page?: number; limit?: number; status?: string } = {}): Promise<EmailDiscoveryHistoryResponse | null> => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (params.page) query.append('page', params.page.toString());
      if (params.limit) query.append('limit', params.limit.toString());
      if (params.status) query.append('status', params.status);

      const res: any = await apiClient.get(`/email-discovery/history?${query.toString()}`);
      return res;
    } catch (err: any) {
      const msg = err.message || 'Failed to fetch discovery execution history';
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // POST /api/email-discovery/run/:leadId
  const runSingle = useCallback(async (leadId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.post(`/email-discovery/run/${leadId}`);
      return res;
    } catch (err: any) {
      const msg = err.message || 'Single lead email discovery failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  // POST /api/email-discovery/run-batch
  const runBatch = useCallback(async (params: BatchRunParams = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.post('/email-discovery/run-batch', params);
      return res;
    } catch (err: any) {
      const msg = err.message || 'Batch email discovery failed';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch leads with discovery status filters
  const getLeads = useCallback(async (params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    emailDiscoveryStatus?: string;
    emailSource?: string;
  } = {}) => {
    setLoading(true);
    setError(null);
    try {
      const query = new URLSearchParams();
      if (params.page) query.append('page', params.page.toString());
      if (params.limit) query.append('limit', params.limit.toString());
      if (params.search) query.append('search', params.search);
      if (params.status) query.append('status', params.status);
      if (params.emailDiscoveryStatus) query.append('emailDiscoveryStatus', params.emailDiscoveryStatus);
      if (params.emailSource) query.append('emailSource', params.emailSource);

      const res: any = await apiClient.get(`/leads?${query.toString()}`);
      return res;
    } catch (err: any) {
      const msg = err.message || 'Failed to fetch leads workstation data';
      setError(msg);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    getStatus,
    getHistory,
    runSingle,
    runBatch,
    getLeads
  };
};
