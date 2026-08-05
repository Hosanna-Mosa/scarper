import { useState, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface EmailTemplate {
  _id: string;
  title: string;
  category: 'Cold Outreach' | 'SEO' | 'Website Development' | 'Automation' | 'Consultation' | 'Custom';
  // Pattern 1: Business HAS a website
  hasWebsiteSubject?: string;
  hasWebsiteBody?: string;
  // Pattern 2: Business HAS NO website
  noWebsiteSubject?: string;
  noWebsiteBody?: string;
  // Fallback single patterns for backwards compatibility
  subjectPattern?: string;
  bodyPattern?: string;
  tone?: string;
  variables?: string[];
  isFavorite?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const useEmailTemplates = () => {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res: any = await apiClient.get('/ai-email/templates');
      if (res.success) {
        setTemplates(res.data || []);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch templates.');
    } finally {
      setLoading(false);
    }
  }, []);

  const createTemplate = async (templateData: Partial<EmailTemplate>): Promise<EmailTemplate | null> => {
    try {
      const res: any = await apiClient.post('/ai-email/templates', templateData);
      if (res.success) {
        await fetchTemplates();
        return res.data;
      }
      throw new Error(res.message || 'Create template failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Create template failed.');
    }
  };

  const updateTemplate = async (id: string, updateData: Partial<EmailTemplate>): Promise<EmailTemplate | null> => {
    try {
      const res: any = await apiClient.put(`/ai-email/templates/${id}`, updateData);
      if (res.success) {
        await fetchTemplates();
        return res.data;
      }
      throw new Error(res.message || 'Update template failed.');
    } catch (err: any) {
      throw new Error(err.message || 'Update template failed.');
    }
  };

  const deleteTemplate = async (id: string): Promise<boolean> => {
    try {
      const res: any = await apiClient.delete(`/ai-email/templates/${id}`);
      if (res.success) {
        await fetchTemplates();
        return true;
      }
      return false;
    } catch (err: any) {
      throw new Error(err.message || 'Delete template failed.');
    }
  };

  return {
    templates,
    loading,
    error,
    fetchTemplates,
    createTemplate,
    updateTemplate,
    deleteTemplate
  };
};

export default useEmailTemplates;
