import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface ScraperJob {
  _id: string;
  jobId: string;
  name: string;
  type: 'GoogleMaps' | 'JustDial';
  status: 'started' | 'running' | 'done' | 'error';
  progress: number;
  params: any;
  resultCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DiscoveredLead {
  _id: string;
  source: 'GoogleMaps' | 'JustDial';
  jobId: string;
  businessName: string;
  phone?: string;
  email?: string;
  website?: string;
  hasWebsite: boolean;
  address?: string;
  rating?: string;
  category?: string;
  city?: string;
  state?: string;
  country?: string;
  isImported: boolean;
  scrapedAt: string;
  reviewsCount?: number;
  totalScore?: number;
  latitude?: number;
  longitude?: number;
  openingHours?: string;
}

export interface ImportSummary {
  imported: number;
  skipped: number;
  duplicates: number;
  failed: number;
}

export const useLeadDiscovery = () => {
  const [jobs, setJobs] = useState<ScraperJob[]>([]);
  const [currentJob, setCurrentJob] = useState<ScraperJob | null>(null);
  const [results, setResults] = useState<DiscoveredLead[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const startSearch = useCallback(async (source: 'GoogleMaps' | 'JustDial', params: any) => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = source === 'GoogleMaps' ? '/googlemaps/scrape' : '/justdial/scrape';
      const response: any = await apiClient.post(endpoint, params);
      if (response.success && response.data) {
        return response.data.job_id || response.data.jobId;
      }
      throw new Error(response.message || 'Failed to start scraping task.');
    } catch (err: any) {
      console.error('[Start Search Error]', err);
      setError(err.message || 'Connection failed.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getJobStatus = useCallback(async (jobId: string, source: 'GoogleMaps' | 'JustDial') => {
    try {
      const endpoint = source === 'GoogleMaps' ? `/googlemaps/status/${jobId}` : `/justdial/status/${jobId}`;
      const response: any = await apiClient.get(endpoint);
      if (response.success) {
        return response.data;
      }
      return null;
    } catch (err) {
      console.error('[Job Status Error]', err);
      return null;
    }
  }, []);

  const fetchJobResults = useCallback(async (jobId: string, source: 'GoogleMaps' | 'JustDial') => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = source === 'GoogleMaps' ? `/googlemaps/results/${jobId}` : `/justdial/results/${jobId}`;
      // This will trigger sync on the backend and return current count
      await apiClient.get(endpoint);
      
      // Fetch the actual leads stored in CRM for this job
      const leadsRes: any = await apiClient.get(`/scraper/history/leads?jobId=${jobId}`);
      if (leadsRes.success) {
        setResults(leadsRes.data || []);
        return leadsRes.data || [];
      }
      throw new Error(leadsRes.message || 'Failed to load scraped records.');
    } catch (err: any) {
      console.error('[Fetch Results Error]', err);
      setError(err.message || 'Failed to fetch search outputs.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response: any = await apiClient.get('/scraper/history/jobs');
      if (response.success) {
        setJobs(response.data || []);
        return response.data || [];
      }
      throw new Error(response.message || 'Failed to retrieve history list.');
    } catch (err: any) {
      console.error('[Fetch History Error]', err);
      setError(err.message || 'Failed to load historical jobs.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteJob = useCallback(async (jobId: string) => {
    setLoading(true);
    setError(null);
    try {
      const response: any = await apiClient.delete(`/scraper/history/jobs/${jobId}`);
      if (response.success) {
        setJobs(prev => prev.filter(j => j._id !== jobId && j.jobId !== jobId));
        return true;
      }
      throw new Error(response.message || 'Failed to delete historical job.');
    } catch (err: any) {
      console.error('[Delete Job Error]', err);
      setError(err.message || 'Delete operation failed.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const importLeads = useCallback(async (leadIds: string[], mergeStrategy: 'skip' | 'merge') => {
    setLoading(true);
    setError(null);
    try {
      const response: any = await apiClient.post('/scraper/import', { leadIds, mergeStrategy });
      if (response.success) {
        // Refilter local results state to reflect imported status
        setResults(prev => prev.map(r => leadIds.includes(r._id) ? { ...r, isImported: true } : r));
        return response.data as ImportSummary;
      }
      throw new Error(response.message || 'Bulk import failed.');
    } catch (err: any) {
      console.error('[Import Leads Error]', err);
      setError(err.message || 'Import operation failed.');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    jobs,
    currentJob,
    results,
    loading,
    error,
    startSearch,
    getJobStatus,
    fetchJobResults,
    fetchHistory,
    deleteJob,
    importLeads,
    setCurrentJob,
    setResults
  };
};

export default useLeadDiscovery;
