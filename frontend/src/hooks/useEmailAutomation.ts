import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface SequenceStep {
  id: string;
  type: 'start' | 'send_email' | 'wait' | 'condition' | 'follow_up' | 'end';
  config: {
    templateId?: string;
    subjectPattern?: string;
    bodyPattern?: string;
    delayAmount?: number;
    delayUnit?: 'minutes' | 'hours' | 'days' | 'weeks' | 'business_days';
    conditionField?: string;
    conditionOperator?: string;
    conditionValue?: string;
  };
}

export interface EmailSequence {
  _id: string;
  title: string;
  description?: string;
  status: 'active' | 'paused' | 'completed' | 'draft';
  triggerRule: 'lead_imported' | 'lead_qualified' | 'ai_score_generated' | 'audit_completed' | 'manual_start' | 'campaign_started';
  stopRules: ('lead_replied' | 'lead_converted' | 'lead_unsubscribed' | 'max_attempts_reached' | 'manual_stop')[];
  maxAttempts: number;
  steps: SequenceStep[];
  category: string;
  enrolledCount: number;
  completedCount: number;
  activeEnrollments?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationStats {
  activeAutomations: number;
  pausedAutomations: number;
  completedExecutions: number;
  runningExecutions: number;
  scheduledExecutions: number;
  emailsWaiting: number;
  emailsSent: number;
  successRate: number;
}

export interface AutomationExecutionLog {
  _id: string;
  sequenceId: any;
  leadId: any;
  currentStepIndex: number;
  status: 'running' | 'paused' | 'completed' | 'failed' | 'stopped';
  stopReason?: string;
  nextExecutionAt: string;
  executionLogs: any[];
  startedAt: string;
  completedAt?: string;
  updatedAt: string;
}

export const useEmailAutomation = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch KPI Stats
  const getStats = useCallback(async (): Promise<AutomationStats | null> => {
    try {
      const res: any = await apiClient.get('/automation/stats');
      if (res.success) return res.data;
      return null;
    } catch (err) {
      console.error('Failed to fetch automation stats', err);
      return null;
    }
  }, []);

  // Fetch Sequences
  const getSequences = useCallback(async (params?: Record<string, any>): Promise<EmailSequence[]> => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/automation/sequences', { params });
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to load sequences.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch Single Sequence
  const getSequenceById = useCallback(async (id: string): Promise<EmailSequence | null> => {
    setLoading(true);
    try {
      const res: any = await apiClient.get(`/automation/sequences/${id}`);
      if (res.success) return res.data;
      return null;
    } catch (err: any) {
      setError(err.message || 'Failed to load sequence details.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Create Sequence
  const createSequence = async (payload: Partial<EmailSequence>) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/automation/sequences', payload);
      if (res.success) return res.data as EmailSequence;
      throw new Error(res.message || 'Create sequence failed.');
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Create sequence failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Update Sequence
  const updateSequence = async (id: string, payload: Partial<EmailSequence>) => {
    setLoading(true);
    try {
      const res: any = await apiClient.put(`/automation/sequences/${id}`, payload);
      if (res.success) return res.data as EmailSequence;
      throw new Error(res.message || 'Update sequence failed.');
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Update failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Delete Sequence
  const deleteSequence = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.delete(`/automation/sequences/${id}`);
      if (res.success) return res;
      throw new Error(res.message || 'Delete sequence failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Delete failed.');
    } finally {
      setLoading(false);
    }
  };

  // Duplicate Sequence
  const duplicateSequence = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/automation/sequences/${id}/duplicate`);
      if (res.success) return res.data as EmailSequence;
      throw new Error(res.message || 'Duplicate failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Duplicate failed.');
    } finally {
      setLoading(false);
    }
  };

  // Toggle Active / Paused
  const toggleSequenceStatus = async (id: string) => {
    try {
      const res: any = await apiClient.post(`/automation/sequences/${id}/toggle`);
      if (res.success) return res.data as EmailSequence;
      throw new Error(res.message || 'Toggle status failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Toggle status failed.');
    }
  };

  // Enroll Leads
  const enrollLeads = async (sequenceId: string, leadIds: string[]) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/automation/enroll', { sequenceId, leadIds });
      if (res.success) return res;
      throw new Error(res.message || 'Enrollment failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Enrollment failed.');
    } finally {
      setLoading(false);
    }
  };

  // Process Automation Worker Step
  const processWorkerStep = async () => {
    try {
      const res: any = await apiClient.post('/automation/process-worker');
      return res;
    } catch (err: any) {
      console.error('Worker step error', err);
      return null;
    }
  };

  // Get History Logs
  const getAutomationHistory = useCallback(async (): Promise<AutomationExecutionLog[]> => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/automation/history');
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch history.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Get Analytics Metrics
  const getAutomationAnalytics = useCallback(async () => {
    try {
      const res: any = await apiClient.get('/automation/analytics');
      if (res.success) return res.data;
      return null;
    } catch (err) {
      console.error('Failed to fetch analytics', err);
      return null;
    }
  }, []);

  return {
    loading,
    error,
    getStats,
    getSequences,
    getSequenceById,
    createSequence,
    updateSequence,
    deleteSequence,
    duplicateSequence,
    toggleSequenceStatus,
    enrollLeads,
    processWorkerStep,
    getAutomationHistory,
    getAutomationAnalytics
  };
};

export default useEmailAutomation;
