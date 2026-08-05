import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, History, RefreshCw } from 'lucide-react';
import { useEmailDiscovery, EmailDiscoveryMetrics, DiscoveryLeadItem } from '../../../hooks/useEmailDiscovery';
import { DiscoveryKpiCards } from '../components/DiscoveryKpiCards';
import { DiscoveryCharts } from '../components/DiscoveryCharts';
import { DiscoveryActionBar } from '../components/DiscoveryActionBar';
import { DiscoveryFiltersBar } from '../components/DiscoveryFiltersBar';
import { DiscoveryMainTable } from '../components/DiscoveryMainTable';
import { DiscoveryLogDrawer } from '../components/DiscoveryLogDrawer';

export const EmailDiscoveryDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { loading, getStatus, getLeads, runSingle, runBatch } = useEmailDiscovery();

  const [metrics, setMetrics] = useState<EmailDiscoveryMetrics | null>(null);
  const [leads, setLeads] = useState<DiscoveryLeadItem[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, totalPages: 1, totalItems: 0 });

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, onSourceFilterChange] = useState('ALL');

  // UI Drawer State
  const [selectedDrawerLead, setSelectedDrawerLead] = useState<DiscoveryLeadItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Toast Notification state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch Dashboard Metrics & Lead Table data
  const loadDashboardData = useCallback(async () => {
    try {
      const statusRes = await getStatus();
      if (statusRes) {
        setMetrics(statusRes);
      }

      const leadsRes = await getLeads({
        page: pagination.page,
        limit: pagination.limit,
        search: searchQuery,
        emailDiscoveryStatus: statusFilter !== 'ALL' ? statusFilter : undefined,
        emailSource: sourceFilter !== 'ALL' ? sourceFilter : undefined
      });

      if (leadsRes && leadsRes.data) {
        setLeads(leadsRes.data);
        setPagination(prev => ({
          ...prev,
          totalItems: leadsRes.pagination?.totalItems || leadsRes.total || 0,
          totalPages: leadsRes.pagination?.totalPages || 1
        }));
      }
    } catch (err: any) {
      if (err?.message) {
        showToast(err.message, 'error');
      }
    }
  }, [getStatus, getLeads, pagination.page, pagination.limit, searchQuery, statusFilter, sourceFilter]);

  // Initial Load + 30s Auto Refresh
  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(() => {
      loadDashboardData();
    }, 30000);

    return () => clearInterval(interval);
  }, [loadDashboardData]);

  // Single Lead Run Handler
  const handleRunSingle = async (leadId: string) => {
    try {
      showToast('Starting email discovery crawl...', 'success');
      await runSingle(leadId);
      showToast('Email discovery completed!', 'success');
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Discovery failed', 'error');
    }
  };

  // Batch Run Handler
  const handleRunBatch = async (params: { retryFailed?: boolean }) => {
    try {
      showToast('Launching batch email discovery crawler...', 'success');
      const res = await runBatch({ retryFailed: params.retryFailed, limit: 50 });
      showToast(`Batch completed! Found ${res.data?.foundCount || 0} emails`, 'success');
      loadDashboardData();
    } catch (err: any) {
      showToast(err.message || 'Batch discovery failed', 'error');
    }
  };

  // CSV Export Handler
  const handleExportCsv = () => {
    if (leads.length === 0) {
      showToast('No leads available to export', 'error');
      return;
    }

    const headers = ['Business Name', 'Website', 'Email', 'Source', 'Discovery Status', 'Source URL'];
    const rows = leads.map(l => [
      `"${l.businessName}"`,
      `"${l.website || ''}"`,
      `"${l.email || ''}"`,
      `"${l.emailSource || ''}"`,
      `"${l.emailDiscoveryStatus || ''}"`,
      `"${l.emailDiscoverySourceUrl || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `email_discovery_leads_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('CSV Export completed successfully!', 'success');
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification Banner */}
      {toast && (
        <div className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl border text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-300 ${
          toast.type === 'success' 
            ? 'bg-teal-500/10 border-teal-500/30 text-teal-600 dark:text-teal-400'
            : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
        }`}>
          <Zap size={16} /> {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Zap className="text-primary" size={24} />
            <h1 className="text-2xl font-brand font-bold tracking-tight text-foreground">
              Email Discovery Engine
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Automated multi-page website crawler for discovering business contact emails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/email-discovery/history')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-muted hover:bg-card-border text-foreground text-xs font-semibold rounded-lg border border-card-border transition-colors cursor-pointer"
          >
            <History size={14} /> Execution History
          </button>

          <button
            onClick={loadDashboardData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* 1. KPI Cards */}
      <DiscoveryKpiCards metrics={metrics} loading={loading} />

      {/* 2. Action Control Bar */}
      <DiscoveryActionBar
        onRunBatch={handleRunBatch}
        onRefresh={loadDashboardData}
        onExportCsv={handleExportCsv}
        loading={loading}
      />

      {/* 3. Coverage Charts */}
      <DiscoveryCharts metrics={metrics} />

      {/* 4. Filters & Search Bar */}
      <DiscoveryFiltersBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        sourceFilter={sourceFilter}
        onSourceFilterChange={onSourceFilterChange}
        onResetFilters={() => {
          setSearchQuery('');
          setStatusFilter('ALL');
          onSourceFilterChange('ALL');
        }}
      />

      {/* 5. Main Datatable & Mobile Cards */}
      <DiscoveryMainTable
        leads={leads}
        loading={loading}
        onRunSingle={handleRunSingle}
        onOpenLogDrawer={(lead) => {
          setSelectedDrawerLead(lead);
          setIsDrawerOpen(true);
        }}
        pagination={{
          page: pagination.page,
          totalPages: pagination.totalPages,
          totalItems: pagination.totalItems,
          onPageChange: (newPage) => setPagination(prev => ({ ...prev, page: newPage }))
        }}
      />

      {/* 6. Crawl Log Slide-Over Drawer */}
      <DiscoveryLogDrawer
        lead={selectedDrawerLead}
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
      />
    </div>
  );
};

export default EmailDiscoveryDashboard;
