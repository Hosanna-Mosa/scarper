import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface OutreachDraft {
  _id: string;
  leadId?: any;
  campaignId?: any;
  subject: string;
  body: string;
  recipientEmail?: string;
  recipientName?: string;
  businessName?: string;
  status: 'draft' | 'ready' | 'scheduled' | 'archived';
  labels: string[];
  templateUsed?: string;
  mergedVariables?: Record<string, string>;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface OutreachStats {
  draftCount: number;
  readyCount: number;
  archivedCount: number;
  templateCount: number;
  recipientsReadyCount: number;
  totalDrafts: number;
  recentlyEdited: OutreachDraft[];
}

export interface OutreachHistoryEntry {
  _id: string;
  draftId?: any;
  leadId?: any;
  action: string;
  templateUsed?: string;
  details?: string;
  performedBy?: string;
  createdAt: string;
}

export const useEmailOutreach = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch Dashboard KPI Stats
  const getStats = useCallback(async (): Promise<OutreachStats | null> => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/email-outreach/stats');
      if (res.success) return res.data;
      return null;
    } catch (err: any) {
      console.error('Failed to load outreach stats', err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch Drafts Datatable
  const getDrafts = useCallback(async (params?: Record<string, any>) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/email-outreach/drafts', { params });
      if (res.success) {
        return {
          drafts: (res.data || []) as OutreachDraft[],
          pagination: res.pagination || { total: 0, page: 1, pages: 1 }
        };
      }
      return { drafts: [], pagination: { total: 0, page: 1, pages: 1 } };
    } catch (err: any) {
      setError(err.message || 'Failed to fetch drafts.');
      return { drafts: [], pagination: { total: 0, page: 1, pages: 1 } };
    } finally {
      setLoading(false);
    }
  }, []);

  // Create Draft
  const createDraft = async (draftData: Partial<OutreachDraft>): Promise<OutreachDraft | null> => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/email-outreach/drafts', draftData);
      if (res.success) return res.data;
      throw new Error(res.message || 'Failed to create draft.');
    } catch (err: any) {
      throw new Error(err.message || 'Create failed.');
    } finally {
      setLoading(false);
    }
  };

  // Update Draft
  const updateDraft = async (id: string, updateData: Partial<OutreachDraft>): Promise<OutreachDraft | null> => {
    setLoading(true);
    try {
      const res: any = await apiClient.put(`/email-outreach/drafts/${id}`, updateData);
      if (res.success) return res.data;
      throw new Error(res.message || 'Failed to update draft.');
    } catch (err: any) {
      throw new Error(err.message || 'Update failed.');
    } finally {
      setLoading(false);
    }
  };

  // Delete Draft
  const deleteDraft = async (id: string): Promise<boolean> => {
    try {
      const res: any = await apiClient.delete(`/email-outreach/drafts/${id}`);
      return !!res.success;
    } catch (err: any) {
      throw new Error(err.message || 'Delete failed.');
    }
  };

  // Bulk Action (status change / delete)
  const bulkAction = async (payload: { draftIds: string[]; action: string; targetStatus?: string; labels?: string[] }) => {
    try {
      const res: any = await apiClient.post('/email-outreach/drafts/bulk-action', payload);
      return res;
    } catch (err: any) {
      throw new Error(err.message || 'Bulk action failed.');
    }
  };

  // Bulk Prepare Drafts with Variable Merging
  const bulkPrepareDrafts = async (payload: {
    leadIds: string[];
    templateId?: string;
    subjectPattern?: string;
    bodyPattern?: string;
    offer?: string;
    cta?: string;
    labels?: string[];
  }) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/email-outreach/drafts/bulk-prepare', payload);
      if (res.success) return res;
      throw new Error(res.message || 'Bulk preparation failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Bulk preparation failed.');
    } finally {
      setLoading(false);
    }
  };

  // Get Recipients List
  const getRecipients = useCallback(async (params?: Record<string, any>) => {
    try {
      const res: any = await apiClient.get('/email-outreach/recipients', { params });
      if (res.success) return res.data || [];
      return [];
    } catch (err) {
      console.error('Fetch recipients error', err);
      return [];
    }
  }, []);

  // Get History Log
  const getHistory = useCallback(async (): Promise<OutreachHistoryEntry[]> => {
    try {
      const res: any = await apiClient.get('/email-outreach/history');
      if (res.success) return res.data || [];
      return [];
    } catch (err) {
      console.error('Fetch history error', err);
      return [];
    }
  }, []);

  return {
    loading,
    error,
    getStats,
    getDrafts,
    createDraft,
    updateDraft,
    deleteDraft,
    bulkAction,
    bulkPrepareDrafts,
    getRecipients,
    getHistory
  };
};

export default useEmailOutreach;
