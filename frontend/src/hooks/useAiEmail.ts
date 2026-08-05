import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface GeneratedEmailData {
  subject: string;
  openingHook?: string;
  pitch?: string;
  body: string;
  signature?: string;
  metadata?: {
    businessName?: string;
    category?: string;
    website?: string;
    city?: string;
    auditScore?: number;
    aiScore?: number;
    tone?: string;
    length?: string;
    language?: string;
    provider?: string;
    model?: string;
  };
}

export interface EmailDraft {
  _id: string;
  leadId?: any;
  subject: string;
  body: string;
  tone: string;
  length: string;
  language: string;
  provider: string;
  model: string;
  temperature: number;
  promptUsed?: string;
  status: 'draft' | 'favorite' | 'archived';
  targetAudience?: string;
  offer?: string;
  cta?: string;
  metadata?: {
    businessName?: string;
    category?: string;
    website?: string;
    city?: string;
    auditScore?: number;
    aiScore?: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AiEmailStats {
  totalGenerated: number;
  totalDrafts: number;
  totalFavorites: number;
  totalTemplates: number;
  recentHistory: EmailDraft[];
}

export const useAiEmail = () => {
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate personalized email
  const generateEmail = async (payload: Record<string, any>): Promise<GeneratedEmailData | null> => {
    setGenerating(true);
    setError(null);
    try {
      const res: any = await apiClient.post('/ai-email/generate', payload);
      if (res.success) {
        return res.data;
      }
      throw new Error(res.message || 'Email generation failed.');
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Generation failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setGenerating(false);
    }
  };

  // Save new draft
  const saveDraft = async (draftData: Record<string, any>): Promise<EmailDraft | null> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.post('/ai-email/drafts', draftData);
      if (res.success) {
        return res.data;
      }
      throw new Error(res.message || 'Failed to save draft.');
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Save failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Get drafts list
  const getDrafts = useCallback(async (params?: Record<string, any>): Promise<EmailDraft[]> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/ai-email/drafts', { params });
      if (res.success) {
        return res.data || [];
      }
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch drafts.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Get single draft by ID
  const getDraftById = useCallback(async (id: string): Promise<EmailDraft | null> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get(`/ai-email/drafts/${id}`);
      if (res.success) {
        return res.data;
      }
      return null;
    } catch (err: any) {
      setError(err.message || 'Draft not found.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Update existing draft
  const updateDraft = async (id: string, updateData: Record<string, any>): Promise<EmailDraft | null> => {
    setLoading(true);
    try {
      const res: any = await apiClient.put(`/ai-email/drafts/${id}`, updateData);
      if (res.success) {
        return res.data;
      }
      throw new Error(res.message || 'Failed to update draft.');
    } catch (err: any) {
      throw new Error(err.message || 'Update failed.');
    } finally {
      setLoading(false);
    }
  };

  // Delete draft
  const deleteDraft = async (id: string): Promise<boolean> => {
    try {
      const res: any = await apiClient.delete(`/ai-email/drafts/${id}`);
      return !!res.success;
    } catch (err: any) {
      throw new Error(err.message || 'Delete failed.');
    }
  };

  // Fetch dashboard stats
  const getStats = useCallback(async (): Promise<AiEmailStats | null> => {
    try {
      const res: any = await apiClient.get('/ai-email/stats');
      if (res.success) {
        return res.data;
      }
      return null;
    } catch (err) {
      console.error('Fetch stats failed', err);
      return null;
    }
  }, []);

  return {
    loading,
    generating,
    error,
    generateEmail,
    saveDraft,
    getDrafts,
    getDraftById,
    updateDraft,
    deleteDraft,
    getStats
  };
};

export default useAiEmail;
