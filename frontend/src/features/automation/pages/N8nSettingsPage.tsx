import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Settings, ArrowLeft, Save, RefreshCw, Server, ShieldCheck, Lock, Key
} from 'lucide-react';
import { useN8nIntegration, N8nConfig } from '../../../hooks/useN8nIntegration';
import { useToast } from '../../../components/Toast';

const N8nSettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { getConfig, updateConfig, testConnection, loading } = useN8nIntegration();

  const [baseUrl, setBaseUrl] = useState('http://localhost:5678');
  const [apiKey, setApiKey] = useState('n8n_api_key_scarper_prod_991823');
  const [webhookSecret, setWebhookSecret] = useState('whsec_scarper_n8n_secret_key');
  const [timeoutMs, setTimeoutMs] = useState(30000);
  const [retryAttempts, setRetryAttempts] = useState(3);
  const [syncIntervalMinutes, setSyncIntervalMinutes] = useState(15);

  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadSettings = async () => {
    const cfg = await getConfig();
    if (cfg) {
      setBaseUrl(cfg.baseUrl);
      setApiKey(cfg.apiKeyMasked);
      setWebhookSecret(cfg.webhookSecretMasked);
      setTimeoutMs(cfg.timeoutMs || 30000);
      setRetryAttempts(cfg.retryAttempts || 3);
      setSyncIntervalMinutes(cfg.syncIntervalMinutes || 15);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const res = await testConnection({
        baseUrl,
        apiKey,
        webhookSecret,
        timeoutMs,
        retryAttempts,
        syncIntervalMinutes
      });
      if (res && (res.success || res.status === 'CONNECTED')) {
        toast(res.message || 'Successfully connected to n8n REST API.', 'success', 'n8n Connected');
      }
    } catch (err: any) {
      toast(err.message || 'n8n Connection Failed', 'error', 'Error');
    } finally {
      setTesting(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateConfig({
        baseUrl,
        apiKey,
        webhookSecret,
        timeoutMs,
        retryAttempts,
        syncIntervalMinutes
      });
      toast('n8n Connection Settings updated cleanly.', 'success', 'Saved');
      loadSettings();
    } catch (err: any) {
      toast(err.message || 'Save failed', 'error', 'Error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 text-left animate-slide-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-card-border pb-4">
        <div>
          <button
            onClick={() => navigate('/automation/n8n')}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-semibold mb-1"
          >
            <ArrowLeft size={13} />
            Back to n8n Dashboard
          </button>
          <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-primary" />
            n8n REST API Connection & Webhook Configuration
          </h2>
        </div>

        <button
          onClick={handleTestConnection}
          disabled={testing}
          className="px-3.5 py-2 border border-card-border hover:bg-muted text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={13} className={testing ? 'animate-spin' : ''} />
          Test Connection
        </button>
      </div>

      {/* Form */}
      <form onSubmit={handleSaveSettings} className="bg-card border border-card-border p-6 rounded-2xl shadow-sm space-y-5 text-xs max-w-2xl">
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-muted-foreground block">n8n Instance Base URL</label>
          <input
            type="url"
            required
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="w-full p-2.5 border border-card-border rounded-xl bg-background font-mono text-xs focus:outline-none"
            placeholder="http://localhost:5678"
          />
          <span className="text-[10px] text-muted-foreground">The HTTP/HTTPS URL of your running n8n instance.</span>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-muted-foreground block">n8n REST API Key</label>
          <div className="relative">
            <Key size={14} className="absolute left-3 top-3 text-muted-foreground" />
            <input
              type="text"
              required
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-card-border rounded-xl bg-background font-mono text-xs focus:outline-none"
            />
          </div>
          <span className="text-[10px] text-muted-foreground">Encrypted API Key for authenticating REST API v1 requests.</span>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-muted-foreground block">Ingress Webhook Signature Secret</label>
          <div className="relative">
            <Lock size={14} className="absolute left-3 top-3 text-muted-foreground" />
            <input
              type="text"
              required
              value={webhookSecret}
              onChange={(e) => setWebhookSecret(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-card-border rounded-xl bg-background font-mono text-xs focus:outline-none"
            />
          </div>
          <span className="text-[10px] text-muted-foreground">Secret key used to sign and validate incoming n8n webhook callbacks.</span>
        </div>

        <div className="grid grid-cols-3 gap-3 pt-2">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-muted-foreground block">Timeout (ms)</label>
            <input
              type="number"
              value={timeoutMs}
              onChange={(e) => setTimeoutMs(Number(e.target.value))}
              className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-muted-foreground block">Retry Attempts</label>
            <input
              type="number"
              value={retryAttempts}
              onChange={(e) => setRetryAttempts(Number(e.target.value))}
              className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-muted-foreground block">Sync Interval (min)</label>
            <input
              type="number"
              value={syncIntervalMinutes}
              onChange={(e) => setSyncIntervalMinutes(Number(e.target.value))}
              className="w-full p-2.5 border border-card-border rounded-xl bg-background font-bold focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-card-border flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow cursor-pointer disabled:opacity-50"
          >
            <Save size={15} />
            {saving ? 'Saving Settings...' : 'Save Settings'}
          </button>
        </div>
      </form>

    </div>
  );
};

export default N8nSettingsPage;
