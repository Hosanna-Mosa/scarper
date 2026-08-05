import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface EmailDeliveryItem {
  _id: string;
  draftId?: any;
  leadId?: any;
  campaignId?: any;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  body: string;
  status: 'queued' | 'sending' | 'delivered' | 'failed' | 'cancelled' | 'retrying';
  smtpResponse?: string;
  messageId?: string;
  provider: string;
  errorMessage?: string;
  retryCount: number;
  maxRetries: number;
  sentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SmtpQueueStatus {
  total: number;
  queued: number;
  sending: number;
  delivered: number;
  failed: number;
  cancelled: number;
  activeQueueItems: EmailDeliveryItem[];
}

export const useSmtpSending = () => {
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validate SMTP Configuration Transporter Connection
  const validateSmtpConfig = async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.post('/email/validate-config');
      return res;
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'SMTP Connection Failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Send single draft immediately
  const sendSingle = async (payload: { draftId?: string; recipientEmail?: string; subject?: string; body?: string; leadId?: string }) => {
    setSending(true);
    setError(null);
    try {
      const res: any = await apiClient.post('/email/send-single', payload);
      if (res.success) return res.data as EmailDeliveryItem;
      throw new Error(res.message || 'Email dispatch failed.');
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Send failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setSending(false);
    }
  };

  // Queue bulk drafts
  const queueBulk = async (draftIds: string[], campaignId?: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/email/queue-bulk', { draftIds, campaignId });
      if (res.success) return res;
      throw new Error(res.message || 'Enqueuing failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Enqueuing failed.');
    } finally {
      setLoading(false);
    }
  };

  // Get Live Queue Status & Metrics
  const getQueueStatus = useCallback(async (): Promise<SmtpQueueStatus | null> => {
    try {
      const res: any = await apiClient.get('/email/queue-status');
      if (res.success) return res.data;
      return null;
    } catch (err) {
      console.error('Failed to get queue status', err);
      return null;
    }
  }, []);

  // Process next item in queue worker
  const processNextQueueItem = async () => {
    try {
      const res: any = await apiClient.post('/email/queue-process');
      return res;
    } catch (err: any) {
      console.error('Queue processing step error', err);
      return null;
    }
  };

  // Cancel remaining queue
  const cancelQueue = async () => {
    try {
      const res: any = await apiClient.post('/email/queue-cancel');
      return res;
    } catch (err: any) {
      throw new Error(err.message || 'Cancel queue failed.');
    }
  };

  // Fetch Sent Emails
  const getSentEmails = useCallback(async (params?: Record<string, any>) => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/email/sent', { params });
      if (res.success) {
        return {
          sentLogs: (res.data || []) as EmailDeliveryItem[],
          pagination: res.pagination || { total: 0, page: 1, pages: 1 }
        };
      }
      return { sentLogs: [], pagination: { total: 0, page: 1, pages: 1 } };
    } catch (err: any) {
      setError(err.message || 'Failed to fetch sent logs.');
      return { sentLogs: [], pagination: { total: 0, page: 1, pages: 1 } };
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch Failed Emails
  const getFailedEmails = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/email/failed');
      if (res.success) return (res.data || []) as EmailDeliveryItem[];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch failed emails.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Retry Failed Email
  const retryFailed = async (id: string) => {
    setSending(true);
    try {
      const res: any = await apiClient.post(`/email/failed/${id}/retry`);
      if (res.success) return res.data as EmailDeliveryItem;
      throw new Error(res.message || 'Retry failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Retry failed.');
    } finally {
      setSending(false);
    }
  };

  // Fetch Full Audit Logs
  const getEmailLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.get('/email/logs');
      if (res.success) return (res.data || []) as EmailDeliveryItem[];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch email logs.');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    sending,
    error,
    validateSmtpConfig,
    sendSingle,
    queueBulk,
    getQueueStatus,
    processNextQueueItem,
    cancelQueue,
    getSentEmails,
    getFailedEmails,
    retryFailed,
    getEmailLogs
  };
};

export default useSmtpSending;
