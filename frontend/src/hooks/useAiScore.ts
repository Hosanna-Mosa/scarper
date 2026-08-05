import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface LeadScoreData {
  _id: string;
  leadId: string;
  score: number;
  priority: 'High' | 'Medium' | 'Low';
  painPoints: string[];
  valueProposition?: string;
  recommendedStrategy?: string;
  emailContext?: {
    subjectDraft?: string;
    personalMessage?: string;
    openingHook?: string;
    pitch?: string;
  };
  learningFeedback?: string;
  createdAt: string;
}

export const useAiScore = (leadId: string | undefined) => {
  const [score, setScore] = useState<LeadScoreData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchScore = useCallback(async (force = false) => {
    if (!leadId) return;
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.post(`/scraper/leads/${leadId}/score${force ? '?force=true' : ''}`);
      if (res.success) {
        setScore(res.data);
      } else {
        setError('Failed to compute lead intelligence metrics.');
      }
    } catch (err: any) {
      console.error('[Fetch AI Score Error]', err);
      setError(err.message || 'AI Scoring service timed out or unavailable.');
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  const generateEmailDraft = async (customInstruction?: string) => {
    if (!leadId) return null;
    try {
      const res: any = await apiClient.post(`/scraper/leads/${leadId}/ai-draft`, { customInstruction });
      if (res.success) {
        return res.data; // Returns generated draft text
      }
    } catch (err: any) {
      console.error('[Generate Draft Error]', err);
      throw new Error(err.message || 'Draft generation failed.');
    }
    return null;
  };

  useEffect(() => {
    fetchScore();
  }, [fetchScore]);

  return {
    score,
    loading,
    error,
    recalculate: () => fetchScore(true),
    generateEmailDraft,
    refresh: () => fetchScore(false)
  };
};

export default useAiScore;
