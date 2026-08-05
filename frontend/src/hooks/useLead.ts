import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface LeadNote {
  _id: string;
  message: string;
  user: {
    _id: string;
    email: string;
    role: string;
  } | string;
  createdAt: string;
}

export interface ActivityLog {
  _id: string;
  activityType: string;
  title: string;
  description: string;
  user?: {
    _id: string;
    email: string;
  } | string;
  createdAt: string;
}

export interface LeadDetails {
  _id: string;
  businessName: string;
  category?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  city?: string;
  state?: string;
  source: string;
  rating?: string | number;
  status: string;
  createdAt: string;
  updatedAt: string;
  assignedTo?: {
    _id: string;
    email: string;
    role: string;
  };
  notesList: LeadNote[];
}

export const useLead = (id: string | undefined) => {
  const [lead, setLead] = useState<LeadDetails | null>(null);
  const [timeline, setTimeline] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLeadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      // Fetch details and timeline in parallel
      const [leadRes, timelineRes]: any = await Promise.all([
        apiClient.get(`/leads/${id}`),
        apiClient.get(`/scraper/leads/${id}/timeline`).catch(() => ({ data: [] }))
      ]);

      if (leadRes.success) {
        setLead(leadRes.data);
      } else {
        setError('Failed to retrieve lead details.');
      }
      setTimeline(timelineRes.data || []);
    } catch (err: any) {
      console.error('[useLead Fetch Error]', err);
      setError(err.message || 'Lead not found or connection failed.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchLeadData();
  }, [fetchLeadData]);

  // Add Note operation
  const addNote = async (message: string) => {
    if (!id || !message.trim()) return;
    try {
      const res: any = await apiClient.post(`/leads/${id}/notes`, { message });
      if (res.success) {
        // Optimistically update notes state in memory
        setLead((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            notesList: [...prev.notesList, res.data]
          };
        });
        return true;
      }
    } catch (err: any) {
      console.error('[Add Note Error]', err);
      throw new Error(err.message || 'Failed to submit note.');
    }
    return false;
  };

  // Status Change operation
  const updateStatus = async (status: string) => {
    if (!id) return;
    try {
      const res: any = await apiClient.patch(`/leads/${id}/status`, { status });
      if (res.success) {
        setLead((prev) => {
          if (!prev) return null;
          return { ...prev, status };
        });
        return true;
      }
    } catch (err: any) {
      console.error('[Update Status Error]', err);
      throw new Error(err.message || 'Failed to change status.');
    }
    return false;
  };

  // Update Lead Details operation
  const updateLeadDetails = async (fields: Partial<LeadDetails>) => {
    if (!id) return;
    try {
      const res: any = await apiClient.put(`/leads/${id}`, fields);
      if (res.success) {
        setLead((prev) => {
          if (!prev) return null;
          return { ...prev, ...fields };
        });
        return true;
      }
    } catch (err: any) {
      console.error('[Update Lead Error]', err);
      throw new Error(err.message || 'Failed to update details.');
    }
    return false;
  };

  return {
    lead,
    timeline,
    loading,
    error,
    addNote,
    updateStatus,
    updateLeadDetails,
    refresh: fetchLeadData
  };
};

export default useLead;
