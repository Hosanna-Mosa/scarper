import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface N8nStats {
  connectionStatus: 'CONNECTED' | 'DISCONNECTED';
  baseUrl: string;
  activeWorkflows: number;
  pausedWorkflows: number;
  failedExecutions: number;
  todayExecutions: number;
  successRate: number;
  avgExecutionTimeMs: number;
}

export interface N8nConfig {
  baseUrl: string;
  apiKeyMasked: string;
  webhookSecretMasked: string;
  timeoutMs: number;
  retryAttempts: number;
  syncIntervalMinutes: number;
  isVerified: boolean;
  lastTestedAt?: string;
}

export interface N8nWorkflowSync {
  _id: string;
  sequenceId?: any;
  n8nWorkflowId: string;
  workflowName: string;
  crmVersion: number;
  n8nVersion: number;
  status: 'synced' | 'outdated' | 'failed' | 'disabled';
  webhookUrl: string;
  healthStatus: 'healthy' | 'warning' | 'failed' | 'outdated' | 'disconnected';
  lastSyncAt: string;
}

export interface N8nExecutionLog {
  _id: string;
  syncId?: any;
  workflowName: string;
  leadId?: any;
  trigger: string;
  n8nExecutionId: string;
  status: 'success' | 'failed' | 'running' | 'cancelled';
  startedAt: string;
  completedAt?: string;
  durationMs: number;
  errorMessage?: string;
}

export const useN8nIntegration = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch KPI Stats
  const getStats = useCallback(async (): Promise<N8nStats | null> => {
    try {
      const res: any = await apiClient.get('/automation/n8n/stats');
      if (res.success) return res.data;
      return null;
    } catch (err) {
      console.error('Failed to fetch n8n stats', err);
      return null;
    }
  }, []);

  // Fetch Config
  const getConfig = useCallback(async (): Promise<N8nConfig | null> => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/automation/n8n/config');
      if (res.success) return res.data;
      return null;
    } catch (err: any) {
      setError(err.message || 'Failed to load config.');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Update Config
  const updateConfig = async (payload: Partial<N8nConfig>) => {
    setLoading(true);
    try {
      const res: any = await apiClient.put('/automation/n8n/config', payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Update config failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Update config failed.');
    } finally {
      setLoading(false);
    }
  };

  // Test Connection
  const testConnection = async (payload?: Partial<N8nConfig>) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/automation/n8n/test-connection', payload || {});
      return res;
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'n8n connection failed.';
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Get Synced Workflows
  const getSyncedWorkflows = useCallback(async (): Promise<N8nWorkflowSync[]> => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/automation/n8n/synced-workflows');
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch synced workflows.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Sync Single Workflow
  const syncWorkflow = async (sequenceId: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/automation/n8n/sync/${sequenceId}`);
      if (res.success) return res.data as N8nWorkflowSync;
      throw new Error(res.message || 'Sync failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Sync failed.');
    } finally {
      setLoading(false);
    }
  };

  // Force Sync All Workflows
  const forceSyncAll = async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/automation/n8n/force-sync-all');
      if (res.success) return res;
      throw new Error(res.message || 'Force sync failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Force sync failed.');
    } finally {
      setLoading(false);
    }
  };

  // Get Execution Logs
  const getExecutionLogs = useCallback(async (): Promise<N8nExecutionLog[]> => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/automation/n8n/logs');
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to load execution logs.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Retry Failed Execution
  const retryFailed = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/automation/n8n/logs/${id}/retry`);
      if (res.success) return res.data as N8nExecutionLog;
      throw new Error(res.message || 'Retry failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Retry failed.');
    } finally {
      setLoading(false);
    }
  };

  // Activate Workflow
  const activateWorkflow = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/n8n/workflows/${id}/activate`);
      if (res.success) return res.data;
      throw new Error(res.message || 'Activation failed');
    } catch (err: any) {
      throw new Error(err.message || 'Activation failed');
    } finally {
      setLoading(false);
    }
  };

  // Deactivate Workflow
  const deactivateWorkflow = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/n8n/workflows/${id}/deactivate`);
      if (res.success) return res.data;
      throw new Error(res.message || 'Deactivation failed');
    } catch (err: any) {
      throw new Error(err.message || 'Deactivation failed');
    } finally {
      setLoading(false);
    }
  };

  // Import Workflow from n8n
  const importWorkflow = async (n8nWorkflowId: string, workflowName?: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/n8n/workflows/import', { n8nWorkflowId, workflowName });
      if (res.success) return res.data;
      throw new Error(res.message || 'Import failed');
    } catch (err: any) {
      throw new Error(err.message || 'Import failed');
    } finally {
      setLoading(false);
    }
  };

  // Export Workflow to n8n
  const exportWorkflow = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/n8n/workflows/export', { mappingId: id });
      if (res.success) return res.data;
      throw new Error(res.message || 'Export failed');
    } catch (err: any) {
      throw new Error(err.message || 'Export failed');
    } finally {
      setLoading(false);
    }
  };

  // Duplicate Workflow
  const duplicateWorkflow = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/n8n/workflows/${id}/duplicate`);
      if (res.success) return res.data;
      throw new Error(res.message || 'Duplicate failed');
    } catch (err: any) {
      throw new Error(err.message || 'Duplicate failed');
    } finally {
      setLoading(false);
    }
  };

  // Delete Workflow
  const deleteWorkflow = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.delete(`/n8n/workflows/${id}`);
      if (res.success) return res;
      throw new Error(res.message || 'Delete failed');
    } catch (err: any) {
      throw new Error(err.message || 'Delete failed');
    } finally {
      setLoading(false);
    }
  };

  // Get Runtime Metrics Analytics
  const getRuntimeMetrics = useCallback(async () => {
    try {
      const res: any = await apiClient.get('/automation/runtime');
      if (res.success) return res.data;
      return null;
    } catch {
      return null;
    }
  }, []);

  // Get Executions Paginated List
  const getExecutions = useCallback(async (filters?: any) => {
    try {
      const res: any = await apiClient.get('/automation/executions', { params: filters });
      if (res.success) return res;
      return { data: [], pagination: { total: 0, page: 1, pages: 1 } };
    } catch {
      return { data: [], pagination: { total: 0, page: 1, pages: 1 } };
    }
  }, []);

  // Get Execution Details Modal Data
  const getExecutionDetails = async (id: string) => {
    try {
      const res: any = await apiClient.get(`/automation/executions/${id}`);
      if (res.success) return res.data;
      throw new Error(res.message || 'Details failed');
    } catch (err: any) {
      throw new Error(err.message || 'Details failed');
    }
  };

  // Retry All Failed Executions Batch
  const retryAllFailed = async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/automation/executions/retry-all');
      if (res.success) return res.data;
      throw new Error(res.message || 'Batch retry failed');
    } catch (err: any) {
      throw new Error(err.message || 'Batch retry failed');
    } finally {
      setLoading(false);
    }
  };

  // Cancel Execution Run
  const cancelExecution = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/automation/executions/${id}/cancel`);
      if (res.success) return res.data;
      throw new Error(res.message || 'Cancel failed');
    } catch (err: any) {
      throw new Error(err.message || 'Cancel failed');
    } finally {
      setLoading(false);
    }
  };

  // Delete Execution Log Record
  const deleteExecution = async (id: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.delete(`/automation/executions/${id}`);
      if (res.success) return res;
      throw new Error(res.message || 'Delete failed');
    } catch (err: any) {
      throw new Error(err.message || 'Delete failed');
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    getStats,
    getConfig,
    updateConfig,
    testConnection,
    getSyncedWorkflows,
    syncWorkflow,
    forceSyncAll,
    activateWorkflow,
    deactivateWorkflow,
    importWorkflow,
    exportWorkflow,
    duplicateWorkflow,
    deleteWorkflow,
    getExecutionLogs,
    retryFailed,
    getRuntimeMetrics,
    getExecutions,
    getExecutionDetails,
    retryAllFailed,
    cancelExecution,
    deleteExecution
  };
};

export default useN8nIntegration;
