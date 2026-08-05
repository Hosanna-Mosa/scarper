import { useState, useEffect } from 'react';

export interface CrmSettings {
  general: {
    companyName: string;
    timezone: string;
    dateFormat: string;
    language: string;
    currency: string;
  };
  profile: {
    adminName: string;
    email: string;
  };
  appearance: {
    theme: 'light' | 'dark' | 'system';
    sidebarCollapsedByDefault: boolean;
    compactMode: boolean;
  };
  smtp: {
    host: string;
    port: number;
    username: string;
    encryption: 'SSL' | 'TLS' | 'None';
    senderName: string;
    senderEmail: string;
  };
  ai: {
    qwenUrl?: string;
    qwenModel?: string;
    geminiKey?: string;
    geminiModel?: string;
    openaiKey: string;
    openaiModel: string;
  };
  scrapers: {
    googleMapsConcurrency: number;
    justdialConcurrency: number;
    rateLimitMs: number;
    retryCount: number;
    timeoutSec: number;
  };
}

const STORAGE_SETTINGS_KEY = 'leadharvest_crm_global_settings';

const defaultSettings: CrmSettings = {
  general: {
    companyName: 'LeadHarvest CRM',
    timezone: 'Asia/Kolkata',
    dateFormat: 'YYYY-MM-DD',
    language: 'English',
    currency: 'INR'
  },
  profile: {
    adminName: 'Hosanna Admin',
    email: 'admin@triozen.com'
  },
  appearance: {
    theme: 'dark',
    sidebarCollapsedByDefault: false,
    compactMode: false
  },
  smtp: {
    host: 'smtp.gmail.com',
    port: 587,
    username: 'outreach@triozen.com',
    encryption: 'TLS',
    senderName: 'Outreach Manager',
    senderEmail: 'outreach@triozen.com'
  },
  ai: {
    qwenUrl: 'https://qwen2.5.triozen.tech/api/chat',
    qwenModel: 'qwen2.5',
    openaiKey: '',
    openaiModel: 'qwen2.5'
  },
  scrapers: {
    googleMapsConcurrency: 5,
    justdialConcurrency: 3,
    rateLimitMs: 1000,
    retryCount: 3,
    timeoutSec: 30
  }
};

export const useSettings = () => {
  const [settings, setSettings] = useState<CrmSettings>(defaultSettings);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (stored) {
      try {
        setSettings(JSON.parse(stored));
      } catch (e) {
        console.error('Failed to parse CRM settings from localStorage', e);
      }
    }
    setLoading(false);
  }, []);

  const saveSettings = async (updated: Partial<CrmSettings>) => {
    setSettings((prev) => {
      const merged = { ...prev, ...updated };
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(merged));
      
      // Apply appearance settings immediately
      if (updated.appearance?.theme) {
        const root = window.document.documentElement;
        if (updated.appearance.theme === 'dark') {
          root.classList.add('dark');
        } else if (updated.appearance.theme === 'light') {
          root.classList.remove('dark');
        }
      }
      
      return merged;
    });
    return true;
  };

  return {
    settings,
    loading,
    saveSettings
  };
};

export default useSettings;
