import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export type WorkflowStepType = 
  | 'EMAIL_DISCOVERY' 
  | 'WEBSITE_AUDIT' 
  | 'AI_SCORE' 
  | 'GENERATE_AI_EMAIL' 
  | 'CREATE_CAMPAIGN' 
  | 'QUEUE_SMTP' 
  | 'PUBLISH_EVENT' 
  | 'LOG' 
  | 'WAIT' 
  | 'CONDITION' 
  | 'NOTIFICATION'
  | 'PARALLEL';

export interface WorkflowStep {
  _id?: string;
  name: string;
  stepType: WorkflowStepType;
  config?: Record<string, any>;
  enabled?: boolean;
}

export interface WorkflowDefinition {
  _id: string;
  name: string;
  description: string;
  triggerEvent: string;
  enabled: boolean;
  steps: WorkflowStep[];
  executionCount?: number;
  avgDurationMs?: number;
  successRate?: number;
  lastRunAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExecutionTimelineStep {
  _id?: string;
  stepName: string;
  stepType: string;
  status: 'running' | 'completed' | 'failed' | 'skipped';
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  output?: any;
  error?: string;
}

export interface WorkflowExecution {
  _id: string;
  executionId: string;
  workflowId: any;
  workflowName?: string;
  leadId?: any;
  event: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  currentStep: string;
  startedAt: string;
  finishedAt?: string;
  durationMs: number;
  retryCount: number;
  outputs?: Record<string, any>;
  timeline?: ExecutionTimelineStep[];
  executionTimeline?: ExecutionTimelineStep[];
  errorDetails?: string;
}

export interface WorkflowAnalytics {
  totalExecutions: number;
  completed: number;
  failed: number;
  running: number;
  successRate: number;
  failureRate: number;
  avgDurationMs: number;
  mostUsedWorkflow: string;
  mostFailedStep: string;
}

export const useWorkflowEngine = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch Workflow Definitions
  const getDefinitions = useCallback(async (): Promise<WorkflowDefinition[]> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/automation/workflows/definitions');
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to load workflow definitions');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Create Workflow Definition
  const createDefinition = async (payload: Partial<WorkflowDefinition>): Promise<WorkflowDefinition | null> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.post('/automation/workflows/definitions', payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Failed to save workflow definition');
    } catch (err: any) {
      setError(err.message || 'Save failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Delete Workflow Definition
  const deleteDefinition = async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.delete(`/automation/workflows/definitions/${id}`);
      if (res.success) return true;
      throw new Error(res.message || 'Failed to delete workflow definition');
    } catch (err: any) {
      setError(err.message || 'Delete failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Fetch Workflow Executions
  const getExecutions = useCallback(async (params?: Record<string, any>) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/automation/workflows/executions', { params });
      if (res.success) {
        return {
          executions: (res.data || []) as WorkflowExecution[],
          pagination: res.pagination || { total: 0, page: 1, pages: 1 }
        };
      }
      return { executions: [], pagination: { total: 0, page: 1, pages: 1 } };
    } catch (err: any) {
      setError(err.message || 'Failed to fetch executions');
      return { executions: [], pagination: { total: 0, page: 1, pages: 1 } };
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch Analytics
  const getAnalytics = useCallback(async (): Promise<WorkflowAnalytics | null> => {
    try {
      const res: any = await apiClient.get('/automation/workflows/analytics');
      if (res.success) return res.data;
      return null;
    } catch (err: any) {
      console.error('Failed to load analytics', err);
      return null;
    }
  }, []);

  // Recover Execution
  const recoverExecution = async (executionId: string, action: 'restart' | 'resume' = 'restart') => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/automation/workflows/recover/${executionId}`, { action });
      if (res.success) return res.data;
      throw new Error(res.message || 'Recovery failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Run Workflow Manually
  const runWorkflowManually = async (definitionId: string, leadId: string, payload: Record<string, any> = {}) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.post(`/automation/workflows/run/${definitionId}`, { leadId, payload });
      if (res.success) return res.data as WorkflowExecution;
      throw new Error(res.message || 'Run workflow failed');
    } catch (err: any) {
      setError(err.message || 'Workflow run error');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    getDefinitions,
    createDefinition,
    deleteDefinition,
    getExecutions,
    getAnalytics,
    recoverExecution,
    runWorkflowManually
  };
};
