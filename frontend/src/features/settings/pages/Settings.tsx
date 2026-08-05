import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, User, Paintbrush, Mail, Brain, Cpu, 
  Key, Radio, Shield, ShieldCheck, RefreshCw, Server, Plus, Trash2, Power, CheckCircle2, AlertCircle
} from 'lucide-react';
import { useSettings, CrmSettings } from '../../../hooks/useSettings';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

type SettingsTab = 'general' | 'profile' | 'appearance' | 'smtp' | 'ai' | 'scrapers' | 'keys' | 'integrations' | 'security' | 'system';

interface SmtpAccount {
  _id: string;
  fromName: string;
  smtpUser: string;
  smtpHost: string;
  smtpPort: number;
  maxPerDay: number;
  sentToday?: number;
  isActive: boolean;
  createdAt: string;
}

const Settings: React.FC = () => {
  const { toast } = useToast();
  const { settings, loading, saveSettings } = useSettings();

  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [isSaving, setIsSaving] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [testingAi, setTestingAi] = useState(false);

  // Multi-SMTP Pool States
  const [smtpPool, setSmtpPool] = useState<SmtpAccount[]>([]);
  const [loadingPool, setLoadingPool] = useState(false);
  const [showAddSmtpModal, setShowAddSmtpModal] = useState(false);
  const [addingSmtp, setAddingSmtp] = useState(false);

  // New SMTP Form state
  const [newFromName, setNewFromName] = useState('Triozen Sales Team');
  const [newSmtpUser, setNewSmtpUser] = useState('');
  const [newSmtpPass, setNewSmtpPass] = useState('');
  const [newSmtpHost, setNewSmtpHost] = useState('smtp.gmail.com');
  const [newSmtpPort, setNewSmtpPort] = useState(465);
  const [newMaxPerDay, setNewMaxPerDay] = useState(200);

  // Form states matching fields
  const [companyName, setCompanyName] = useState(settings.general?.companyName || '');
  const [timezone, setTimezone] = useState(settings.general?.timezone || '');
  const [adminName, setAdminName] = useState(settings.profile?.adminName || '');
  const [adminEmail, setAdminEmail] = useState(settings.profile?.email || '');
  
  const [geminiKey, setGeminiKey] = useState(settings.ai?.geminiKey || '');
  const [geminiModel, setGeminiModel] = useState(settings.ai?.geminiModel || '');

  const [googleConcurrency, setGoogleConcurrency] = useState(settings.scrapers?.googleMapsConcurrency || 5);
  const [retryCount, setRetryCount] = useState(settings.scrapers?.retryCount || 3);

  // Fetch Multi-SMTP Pool
  const fetchSmtpPool = async () => {
    setLoadingPool(true);
    try {
      const res: any = await apiClient.get('/settings/smtp-pool');
      if (res.success) {
        setSmtpPool(res.data || []);
      }
    } catch (err) {
      console.warn('Failed to load SMTP pool', err);
    } finally {
      setLoadingPool(false);
    }
  };

  useEffect(() => {
    fetchSmtpPool();
  }, []);

  // Sync inputs on load
  useEffect(() => {
    if (settings) {
      setCompanyName(settings.general.companyName);
      setTimezone(settings.general.timezone);
      setAdminName(settings.profile.adminName);
      setAdminEmail(settings.profile.email);
      setGeminiKey(settings.ai?.geminiKey || '');
      setGeminiModel(settings.ai?.geminiModel || 'qwen2.5');
      setGoogleConcurrency(settings.scrapers.googleMapsConcurrency);
      setRetryCount(settings.scrapers.retryCount);
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: Partial<CrmSettings> = {};
      if (activeTab === 'general') {
        payload.general = { ...settings.general, companyName, timezone };
      } else if (activeTab === 'profile') {
        payload.profile = { adminName, email: adminEmail };
      } else if (activeTab === 'ai') {
        payload.ai = { ...settings.ai, geminiKey, geminiModel };
      } else if (activeTab === 'scrapers') {
        payload.scrapers = { ...settings.scrapers, googleMapsConcurrency: Number(googleConcurrency), retryCount: Number(retryCount) };
      }
      
      await saveSettings(payload);
      toast('CRM configuration profiles saved successfully.', 'success', 'Saved');
    } catch (err: any) {
      toast(err.message || 'Failed to save config profile.', 'error', 'Error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSmtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSmtpUser || !newSmtpPass) {
      toast('Please provide SMTP email address and app password.', 'error', 'Validation Error');
      return;
    }
    setAddingSmtp(true);
    try {
      const res: any = await apiClient.post('/settings/smtp-pool', {
        fromName: newFromName,
        smtpUser: newSmtpUser,
        smtpPass: newSmtpPass,
        smtpHost: newSmtpHost,
        smtpPort: Number(newSmtpPort),
        maxPerDay: Number(newMaxPerDay)
      });

      if (res.success) {
        toast(res.message || 'SMTP Account verified and added to multi-SMTP pool!', 'success', 'Mailbox Added');
        setShowAddSmtpModal(false);
        setNewSmtpUser('');
        setNewSmtpPass('');
        fetchSmtpPool();
      }
    } catch (err: any) {
      toast(err.response?.data?.message || err.message || 'SMTP connection verification failed.', 'error', 'Verification Failed');
    } finally {
      setAddingSmtp(false);
    }
  };

  const handleToggleSmtp = async (id: string) => {
    try {
      const res: any = await apiClient.put(`/settings/smtp-pool/${id}/toggle`);
      if (res.success) {
        toast(res.message, 'success', 'Status Updated');
        fetchSmtpPool();
      }
    } catch (err: any) {
      toast('Failed to update mailbox status.', 'error', 'Error');
    }
  };

  const handleDeleteSmtp = async (id: string) => {
    try {
      const res: any = await apiClient.delete(`/settings/smtp-pool/${id}`);
      if (res.success) {
        toast('SMTP account removed from pool.', 'success', 'Deleted');
        fetchSmtpPool();
      }
    } catch (err: any) {
      toast('Failed to delete SMTP account.', 'error', 'Error');
    }
  };

  const handleTestSmtpConnection = async () => {
    setTestingConnection(true);
    try {
      const res: any = await apiClient.post('/settings/test-smtp');
      if (res.success) {
        toast(res.message || 'Default SMTP server connection verified successfully!', 'success', 'SMTP Verified');
      } else {
        toast(res.message || 'SMTP connection failed.', 'error', 'SMTP Error');
      }
    } catch (err: any) {
      toast(err.message || 'Failed to verify SMTP connection. Check backend/.env credentials.', 'error', 'SMTP Verification Error');
    } finally {
      setTestingConnection(false);
    }
  };

  const handleTestAiConnection = async () => {
    setTestingAi(true);
    try {
      const res: any = await apiClient.post('/settings/test-ai');
      if (res.success) {
        toast(res.message || 'Qwen 2.5 AI connection verified successfully!', 'success', 'AI Model Active');
      } else {
        toast(res.message || 'AI model test failed.', 'error', 'AI Connection Error');
      }
    } catch (err: any) {
      toast(err.message || 'Failed to test Qwen 2.5 AI connection.', 'error', 'AI Connection Error');
    } finally {
      setTestingAi(false);
    }
  };

  const handleThemeChange = async (theme: 'light' | 'dark' | 'system') => {
    await saveSettings({
      appearance: { ...settings.appearance, theme }
    });
    toast(`Theme changed to ${theme}.`, 'success', 'Appearance updated');
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-10 bg-card border border-card-border w-1/3 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="h-48 bg-card border border-card-border rounded-xl" />
          <div className="lg:col-span-3 h-96 bg-card border border-card-border rounded-xl" />
        </div>
      </div>
    );
  }

  const navigationItems = [
    { id: 'general', label: 'General', icon: SettingsIcon },
    { id: 'profile', label: 'Admin Profile', icon: User },
    { id: 'appearance', label: 'Appearance', icon: Paintbrush },
    { id: 'smtp', label: 'Multi-SMTP Pool', icon: Mail },
    { id: 'ai', label: 'AI Models', icon: Brain },
    { id: 'scrapers', label: 'Scrapers config', icon: Cpu },
    { id: 'keys', label: 'API Keys', icon: Key },
    { id: 'integrations', label: 'Integrations', icon: Radio },
    { id: 'security', label: 'Security', icon: Shield },
    { id: 'system', label: 'System Info', icon: Server }
  ];

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold font-brand tracking-tight">CRM Configurations</h2>
        <p className="text-xs text-muted-foreground font-semibold">Manage system environment parameters, crawler settings, API access, and Multi-SMTP pool mailboxes.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Side Navigation Tabs */}
        <div className="bg-card border border-card-border rounded-xl p-3.5 space-y-1 self-start shadow-sm text-xs font-semibold text-muted-foreground">
          {navigationItems.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as SettingsTab)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${active ? 'bg-primary text-white font-bold' : 'hover:bg-muted hover:text-foreground'}`}
              >
                <Icon size={13} />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Right Side Form Workspace */}
        <div className="lg:col-span-3">
          
          <form onSubmit={handleSave} className="bg-card border border-card-border rounded-xl p-6 shadow-sm space-y-5">
            
            {/* 1. GENERAL TAB */}
            {activeTab === 'general' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <h3 className="text-sm font-bold text-foreground font-brand">General CRM Configurations</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5 col-span-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider block">Company Name</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider block">Default Timezone</label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="America/New_York">America/New_York (EST)</option>
                      <option value="UTC">Coordinated Universal Time (UTC)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider block">Currency</label>
                    <select
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                      disabled
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* 2. PROFILE TAB */}
            {activeTab === 'profile' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <h3 className="text-sm font-bold text-foreground font-brand">Admin Account Details</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider block">Display Name</label>
                    <input
                      type="text"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider block">Email Address</label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 3. APPEARANCE TAB */}
            {activeTab === 'appearance' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <h3 className="text-sm font-bold text-foreground font-brand">Appearance & Themes</h3>
                
                <div className="space-y-3">
                  <label className="text-[10px] font-bold uppercase tracking-wider block">Interface Color Scheme</label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => handleThemeChange('light')}
                      className={`p-3.5 border rounded-lg flex flex-col items-center gap-1 hover:bg-muted ${settings.appearance?.theme === 'light' ? 'border-primary bg-primary/5 text-primary' : 'border-card-border text-foreground'}`}
                    >
                      <span className="font-bold">Light mode</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleThemeChange('dark')}
                      className={`p-3.5 border rounded-lg flex flex-col items-center gap-1 hover:bg-muted ${settings.appearance?.theme === 'dark' ? 'border-primary bg-primary/5 text-primary' : 'border-card-border text-foreground'}`}
                    >
                      <span className="font-bold">Dark mode</span>
                    </button>
                    <button
                      type="button"
                      disabled
                      className="p-3.5 border border-card-border rounded-lg flex flex-col items-center gap-1 opacity-50 cursor-not-allowed"
                    >
                      <span className="font-bold">System theme</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 4. MULTI-SMTP POOL TAB */}
            {activeTab === 'smtp' && (
              <div className="space-y-5 animate-slide-in text-xs font-semibold text-muted-foreground">
                <div className="flex justify-between items-center border-b border-card-border pb-3 flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-foreground font-brand">Multi-SMTP Account Mailbox Pool</h3>
                    <p className="text-[10px] text-muted-foreground font-normal">Round-Robin Mailbox Rotation with Human Jittered Delays & Daily Caps</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleTestSmtpConnection}
                      disabled={testingConnection}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted hover:bg-card border border-card-border text-foreground text-xs font-bold rounded-lg cursor-pointer transition-colors shadow-sm"
                    >
                      <RefreshCw size={12} className={testingConnection ? 'animate-spin' : ''} />
                      {testingConnection ? 'Testing Default...' : 'Test .env SMTP'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddSmtpModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg cursor-pointer transition-colors shadow-sm"
                    >
                      <Plus size={13} /> Add SMTP Mailbox
                    </button>
                  </div>
                </div>

                {/* Pool Status Summary */}
                <div className="bg-primary/5 border border-primary/20 p-3.5 rounded-xl flex items-center justify-between gap-3 text-xs text-foreground">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-primary" />
                    <div>
                      <span className="font-bold block">Active Pool Mailboxes: {smtpPool.filter(a => a.isActive).length} / {smtpPool.length}</span>
                      <span className="text-[10px] text-muted-foreground font-normal">Automatic round-robin rotation active with 30-60s human jitter delay</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-primary bg-primary/10 border border-primary/20 px-2.5 py-1 rounded-md">
                    24/7 Pool Ready
                  </span>
                </div>

                {/* SMTP Pool Accounts List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Configured Pool Accounts</h4>
                  {loadingPool ? (
                    <div className="p-8 text-center text-muted-foreground animate-pulse">Loading SMTP Pool Mailboxes...</div>
                  ) : smtpPool.length === 0 ? (
                    <div className="p-6 border border-card-border border-dashed rounded-xl text-center space-y-2 bg-muted/20">
                      <AlertCircle size={24} className="mx-auto text-primary opacity-60" />
                      <p className="font-bold text-foreground">No Custom SMTP Mailboxes Added Yet</p>
                      <p className="text-[11px] text-muted-foreground max-w-md mx-auto">
                        The 24/7 worker is currently using your primary <code className="bg-muted px-1.5 py-0.5 rounded text-primary">.env</code> SMTP credentials. Click <strong>+ Add SMTP Mailbox</strong> above to scale your sending pool!
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3">
                      {smtpPool.map((account) => (
                        <div key={account._id} className="p-4 border border-card-border bg-card rounded-xl flex items-center justify-between gap-3 shadow-sm hover:border-primary/40 transition-all flex-wrap">
                          <div className="space-y-1.5 flex-1 min-w-[240px]">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-foreground text-xs">{account.smtpUser}</span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${account.isActive ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-muted text-muted-foreground border border-card-border'}`}>
                                {account.isActive ? 'Active' : 'Paused'}
                              </span>
                            </div>
                            <div className="flex items-center gap-4 text-[11px] text-muted-foreground font-normal flex-wrap">
                              <span>Sender: <strong className="text-foreground">{account.fromName}</strong></span>
                              <span>Host: <strong className="text-foreground">{account.smtpHost}:{account.smtpPort}</strong></span>
                              <span>Daily Quota: <strong className="text-primary font-bold">{account.sentToday || 0} / {account.maxPerDay || 500} Sent Today</strong></span>
                            </div>
                            {/* Daily Quota Progress Bar */}
                            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                              <div 
                                className="bg-primary h-1.5 rounded-full transition-all"
                                style={{ width: `${Math.min(100, Math.round(((account.sentToday || 0) / (account.maxPerDay || 500)) * 100))}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleSmtp(account._id)}
                              className={`p-2 rounded-lg border transition-colors cursor-pointer ${account.isActive ? 'border-amber-500/30 text-amber-500 hover:bg-amber-500/10' : 'border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10'}`}
                              title={account.isActive ? 'Pause Mailbox' : 'Activate Mailbox'}
                            >
                              <Power size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSmtp(account._id)}
                              className="p-2 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                              title="Delete Mailbox"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 5. AI PROVIDERS TAB */}
            {activeTab === 'ai' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <div className="flex justify-between items-center border-b border-card-border pb-3 flex-wrap gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-foreground font-brand">AI Intelligence Settings</h3>
                    <p className="text-[10px] text-muted-foreground font-normal">Custom Deployed Qwen 2.5 AI Engine</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleTestAiConnection}
                    disabled={testingAi}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold rounded-lg cursor-pointer transition-colors shadow-sm"
                  >
                    <RefreshCw size={12} className={testingAi ? 'animate-spin' : ''} />
                    {testingAi ? 'Testing Qwen 2.5 AI...' : 'Test AI Connection'}
                  </button>
                </div>
                
                <div className="space-y-4">
                  <div className="p-3.5 border border-card-border bg-primary/5 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="font-bold text-foreground text-xs block">Qwen 2.5 AI API Endpoint</span>
                      <span className="text-[10px] text-muted-foreground">https://qwen2.5.triozen.tech/api/chat (Active Endpoint)</span>
                    </div>
                    <span className="px-2.5 py-1 border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 rounded-md text-[10px] font-bold">
                      Custom Deployed AI
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider block">Active Generation Model</label>
                    <select
                      value="qwen2.5"
                      disabled
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                    >
                      <option value="qwen2.5">Qwen 2.5 AI (Custom Deployed Engine)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* 6. SCRAPERS TAB */}
            {activeTab === 'scrapers' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <h3 className="text-sm font-bold text-foreground font-brand">Crawler Limits & Concurrency</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider block">Google Maps Concurrency</label>
                    <input
                      type="number"
                      required
                      value={googleConcurrency}
                      onChange={(e) => setGoogleConcurrency(Number(e.target.value) || 5)}
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider block">Scraper retry attempts</label>
                    <input
                      type="number"
                      required
                      value={retryCount}
                      onChange={(e) => setRetryCount(Number(e.target.value) || 3)}
                      className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 7. API KEYS */}
            {activeTab === 'keys' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <h3 className="text-sm font-bold text-foreground font-brand">Environment Managed API Keys</h3>
                <div className="p-4 border border-card-border bg-card rounded-xl space-y-3">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    All service API keys (Apify, Google Maps, Gemini AI, SMTP) are securely managed via backend <code className="bg-muted px-1.5 py-0.5 rounded text-primary font-mono text-[11px]">.env</code> environment configuration files.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                    <div className="p-3 border border-card-border rounded-lg bg-muted/20 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-foreground text-xs">Apify Scraper API Token</p>
                        <p className="text-[10px] text-muted-foreground">python-scrapers/googlemaps_api/.env</p>
                      </div>
                      <span className="px-2 py-0.5 bg-status-interested/10 text-status-interested rounded text-[9px] font-bold">Active in .env</span>
                    </div>
                    <div className="p-3 border border-card-border rounded-lg bg-muted/20 flex justify-between items-center">
                      <div>
                        <p className="font-bold text-foreground text-xs">Backend Database URI & JWT</p>
                        <p className="text-[10px] text-muted-foreground">backend/.env</p>
                      </div>
                      <span className="px-2 py-0.5 bg-status-interested/10 text-status-interested rounded text-[9px] font-bold">Active in .env</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 8. INTEGRATIONS TAB */}
            {activeTab === 'integrations' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <h3 className="text-sm font-bold text-foreground font-brand">External Software Connectors</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 border border-card-border rounded-xl flex justify-between items-center bg-card">
                    <div>
                      <span className="font-bold text-foreground text-xs block">n8n Workflow Webhooks</span>
                      <span className="text-[10px] text-muted-foreground">Auto-triggered follow-up sequences</span>
                    </div>
                    <span className="px-2 py-0.5 border border-status-interested/25 bg-status-interested/10 text-status-interested rounded text-[9px] font-bold">CONNECTED</span>
                  </div>
                </div>
              </div>
            )}

            {/* 9. SECURITY TAB */}
            {activeTab === 'security' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <h3 className="text-sm font-bold text-foreground font-brand">Session & Access Control</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center border-b border-card-border pb-3.5">
                    <div>
                      <p className="font-bold text-foreground text-xs">Two-Factor Authentication (2FA)</p>
                      <p className="text-[10px] text-muted-foreground">Enable OTP verification on logging in</p>
                    </div>
                    <button type="button" disabled className="px-3 py-1.5 border border-card-border rounded text-[10px] font-bold bg-muted/40 cursor-not-allowed text-muted-foreground">Disabled</button>
                  </div>
                </div>
              </div>
            )}

            {/* 10. SYSTEM INFORMATION TAB */}
            {activeTab === 'system' && (
              <div className="space-y-4 animate-slide-in text-xs font-semibold text-muted-foreground">
                <h3 className="text-sm font-bold text-foreground font-brand">CRM System Metadata</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 border border-card-border rounded-xl bg-card">
                    <span className="text-[10px] text-muted-foreground font-bold">Application Environment</span>
                    <p className="font-bold text-foreground text-xs mt-0.5">Vite + React (Production Mode)</p>
                  </div>
                  <div className="p-3 border border-card-border rounded-xl bg-card">
                    <span className="text-[10px] text-muted-foreground font-bold">Database Status</span>
                    <p className="font-bold text-status-interested text-xs mt-0.5 flex items-center gap-1">
                      <ShieldCheck size={14} /> Connected (MongoDB)
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Save Buttons Footer */}
            {!['keys', 'integrations', 'security', 'system', 'appearance', 'smtp'].includes(activeTab) && (
              <div className="pt-4 border-t border-card-border flex justify-end gap-3 text-xs font-bold">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white rounded-lg shadow transition-all cursor-pointer"
                >
                  {isSaving ? 'Saving configs...' : 'Save Settings'}
                </button>
              </div>
            )}

          </form>

        </div>

      </div>

      {/* Add SMTP Account Modal */}
      {showAddSmtpModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-card border border-card-border rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-xs font-semibold text-muted-foreground text-left">
            <h3 className="text-sm font-bold text-foreground font-brand flex items-center gap-2">
              <Mail size={16} className="text-primary" />
              Add Multi-SMTP Mailbox Account
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Add a new sending mailbox to your 24/7 outreach pool. Backend will verify credentials via Nodemailer before adding.
            </p>

            <form onSubmit={handleAddSmtpSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider block">Sender Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Triozen Sales Team"
                  value={newFromName}
                  onChange={(e) => setNewFromName(e.target.value)}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider block">SMTP Email / Username</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. sales1@triozen.tech"
                  value={newSmtpUser}
                  onChange={(e) => setNewSmtpUser(e.target.value)}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider block">SMTP App Password</label>
                <input
                  type="password"
                  required
                  placeholder="App Password or Account Password"
                  value={newSmtpPass}
                  onChange={(e) => setNewSmtpPass(e.target.value)}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider block">SMTP Host</label>
                  <input
                    type="text"
                    required
                    value={newSmtpHost}
                    onChange={(e) => setNewSmtpHost(e.target.value)}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider block">SMTP Port</label>
                  <input
                    type="number"
                    required
                    value={newSmtpPort}
                    onChange={(e) => setNewSmtpPort(Number(e.target.value))}
                    className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider block">Daily Email Sending Cap</label>
                <input
                  type="number"
                  required
                  value={newMaxPerDay}
                  onChange={(e) => setNewMaxPerDay(Number(e.target.value))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddSmtpModal(false)}
                  className="px-3.5 py-2 border border-card-border rounded-lg text-foreground hover:bg-muted font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSmtp}
                  className="px-4 py-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white rounded-lg font-bold shadow transition-all cursor-pointer flex items-center gap-1.5"
                >
                  {addingSmtp && <RefreshCw size={12} className="animate-spin" />}
                  {addingSmtp ? 'Verifying Credentials...' : 'Verify & Add Mailbox'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Settings;
