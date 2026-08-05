import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface WebsiteAuditData {
  _id: string;
  leadId: string;
  domain: string;
  seo: {
    title?: string;
    description?: string;
    hasH1: boolean;
    h1Count: number;
    missingMeta: boolean;
    openGraph: boolean;
  };
  performance: {
    hasImageAlt: boolean;
    loadTimeMs: number;
    pageSizeBytes: number;
  };
  security: {
    isHttps: boolean;
    hasSsl: boolean;
    securityHeaders: string[];
  };
  presence: {
    socialLinks: string[];
    phoneFound?: string;
    emailFound?: string;
    hasGoogleAnalytics: boolean;
    hasPixel: boolean;
    technologies: string[];
  };
  conversion: {
    hasCTA: boolean;
    hasBookingSystem: boolean;
    hasWhatsAppWidget: boolean;
  };
  auditScore: number;
  websiteHealthScore?: number;
  summary?: {
    brokenPages: number;
    brokenImages: number;
    brokenButtons: number;
    brokenForms: number;
    seoIssues: number;
    missingAltTags: number;
    securityIssues: number;
    performanceIssues: number;
  };
  detailedFindings?: {
    brokenPages: Array<{ page: string; url: string; status: number; reason: string }>;
    brokenImages: Array<{ page: string; image: string; status: number }>;
    brokenButtons: Array<{ page: string; text: string; href: string; issue: string }>;
    brokenForms: Array<{ page: string; issue: string }>;
    seoIssues: Array<{ page: string; issue: string }>;
    missingAltTags: Array<{ page: string; image: string }>;
    securityIssues: Array<{ issue: string }>;
    performanceIssues: Array<{ issue: string }>;
  };
  createdAt: string;
  updatedAt: string;
}

export const useWebsiteAudit = (leadId: string | null) => {
  const [audit, setAudit] = useState<WebsiteAuditData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [auditStatus, setAuditStatus] = useState<'NeverRun' | 'Auditing' | 'Completed' | 'Failed'>('NeverRun');
  const [error, setError] = useState<string | null>(null);

  const fetchAudit = useCallback(async () => {
    if (!leadId) return;
    setLoading(true);
    setError(null);
    try {
      // First, get the lead status to see if it's currently auditing
      const leadRes: any = await apiClient.get(`/leads/${leadId}`);
      const status = leadRes?.data?.auditStatus || 'NeverRun';
      setAuditStatus(status);

      if (status === 'Completed' || status === 'Failed') {
        const auditRes: any = await apiClient.get(`/scraper/leads/${leadId}/audit`);
        if (auditRes.success) {
          setAudit(auditRes.data);
        } else {
          setError('Failed to load audit metrics.');
        }
      }
    } catch (err: any) {
      console.error('[Fetch Audit Error]', err);
      setError(err.message || 'Audit service unavailable.');
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  const triggerAudit = async () => {
    if (!leadId) return false;
    setLoading(true);
    try {
      const res: any = await apiClient.post(`/scraper/leads/${leadId}/audit`);
      if (res.success) {
        setAuditStatus('Completed');
        setAudit(res.data);
        return true;
      }
    } catch (err: any) {
      console.error('[Trigger Audit Error]', err);
      setAuditStatus('Failed');
      setError(err.message || 'Failed to execute website scanner.');
    } finally {
      setLoading(false);
    }
    return false;
  };

  useEffect(() => {
    fetchAudit();
  }, [fetchAudit]);

  // Poll audit status if currently auditing
  useEffect(() => {
    let interval: any = null;
    if (auditStatus === 'Auditing') {
      interval = setInterval(() => {
        fetchAudit();
      }, 3000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [auditStatus, fetchAudit]);

  return {
    audit,
    loading,
    auditStatus,
    error,
    triggerAudit,
    refresh: fetchAudit
  };
};

export default useWebsiteAudit;
