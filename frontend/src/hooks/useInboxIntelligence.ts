import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface EmailAttachment {
  _id?: string;
  filename: string;
  contentType: string;
  size: number;
  url: string;
}

export interface SuggestedReply {
  _id?: string;
  label: string;
  body: string;
}

export interface EmailMessage {
  _id: string;
  threadId: string;
  senderEmail: string;
  senderName: string;
  recipientEmail: string;
  subject: string;
  bodyHtml: string;
  bodyText: string;
  direction: 'INBOUND' | 'OUTBOUND';
  attachments?: EmailAttachment[];
  aiClassification?: string;
  sentiment?: 'Positive' | 'Neutral' | 'Negative';
  aiConfidence?: number;
  suggestedReplies?: SuggestedReply[];
  createdAt: string;
}

export interface EmailThread {
  _id: string;
  subject: string;
  leadId?: any;
  campaignId?: any;
  folder: 'Inbox' | 'Sent' | 'Drafts' | 'Scheduled' | 'Spam' | 'Trash' | 'Archived';
  unreadCount: number;
  lastMessageAt: string;
  snippet: string;
  aiClassification: string;
  sentiment: 'Positive' | 'Neutral' | 'Negative';
  aiSummary: string;
  aiConfidence?: number;
  createdAt: string;
}

export interface InboxAnalytics {
  totalReplies: number;
  unreadCount: number;
  awaitingReply: number;
  interested: number;
  meetingsRequested: number;
  spam: number;
  bounces: number;
  replyRate: number;
  bounceRate: number;
  aiClassifiedReplies: number;
}

export const useInboxIntelligence = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch Inbox Analytics
  const getAnalytics = useCallback(async (): Promise<InboxAnalytics | null> => {
    try {
      const res: any = await apiClient.get('/inbox/analytics');
      if (res.success) return res.data;
      return null;
    } catch (err) {
      return null;
    }
  }, []);

  // Fetch Threads by folder/search
  const getThreads = useCallback(async (params?: Record<string, any>): Promise<EmailThread[]> => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/inbox', { params });
      if (res.success) return res.data || [];
      return [];
    } catch (err: any) {
      setError(err.message || 'Failed to fetch threads');
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch Thread Details
  const getThreadById = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get(`/inbox/${id}`);
      if (res.success) {
        return {
          thread: res.data.thread as EmailThread,
          messages: (res.data.messages || []) as EmailMessage[]
        };
      }
      return null;
    } catch (err: any) {
      setError(err.message || 'Failed to fetch thread details');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // Send Outbound Message
  const sendMessage = async (payload: { recipientEmail: string; subject: string; bodyText: string; bodyHtml?: string; leadId?: string }) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/inbox/send', payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Send message failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Reply to Thread
  const replyToThread = async (threadId: string, bodyText: string) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/inbox/reply', { threadId, bodyText });
      if (res.success) return res.data;
      throw new Error(res.message || 'Reply failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Trigger Inbox Sync
  const syncInbox = async () => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/inbox/sync');
      if (res.success) return res.data;
      throw new Error(res.message || 'Sync failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Classify Inbound Reply (Simulation)
  const classifyMessage = async (payload: { senderEmail?: string; recipientEmail?: string; subject?: string; bodyText?: string }) => {
    setLoading(true);
    try {
      const res: any = await apiClient.post('/inbox/classify', payload);
      if (res.success) return res.data;
      throw new Error(res.message || 'Classification failed');
    } catch (err: any) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    getAnalytics,
    getThreads,
    getThreadById,
    sendMessage,
    replyToThread,
    syncInbox,
    classifyMessage
  };
};
