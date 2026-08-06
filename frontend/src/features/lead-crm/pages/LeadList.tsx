import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Search, SlidersHorizontal, ArrowUpDown, ChevronLeft, ChevronRight, 
  ChevronsLeft, ChevronsRight, Eye, MoreVertical, Trash2, Copy, 
  ExternalLink, Phone, Mail, RefreshCw, EyeOff, Check, X, ShieldAlert, Trash, UserCheck
} from 'lucide-react';
import { useLeads, LeadFilters } from '../../../hooks/useLeads';
import { useToast } from '../../../components/Toast';
import apiClient from '../../../api/apiClient';

// Columns definitions
const DEFAULT_COLUMNS = {
  businessName: true,
  category: true,
  phone: true,
  email: true,
  website: true,
  city: true,
  source: true,
  rating: true,
  status: true,
  createdAt: true,
  actions: true
};

const LeadList: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Custom Hook
  const {
    leads, pagination, loading, error,
    search, setSearch, sortBy, setSortBy,
    filters, setFilters, setPage, setLimit,
    resetFilters, refresh
  } = useLeads();

  // Local state for debounced search
  const [localSearch, setLocalSearch] = useState(search);
  
  // Filter Drawer State
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState<LeadFilters>({});

  // Column Visibility State (Persisted in LocalStorage)
  const [columns, setColumns] = useState(() => {
    const saved = localStorage.getItem('leadColumns');
    return saved ? JSON.parse(saved) : DEFAULT_COLUMNS;
  });

  // Bulk Selection States
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkStatusOpen, setBulkStatusOpen] = useState(false);
  const [assignedAgent, setAssignedAgent] = useState('');
  const [bulkStatus, setBulkStatus] = useState('');
  const [agents, setAgents] = useState<{ _id: string; email: string }[]>([]);

  // Row Action Dropdown Focus
  const [activeRowMenu, setActiveRowMenu] = useState<string | null>(null);

  // Debounced search logic - only update when localSearch actually changes
  useEffect(() => {
    if (localSearch === search) return;
    const timer = setTimeout(() => {
      setSearch(localSearch);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [localSearch]);

  // Persist column choices
  useEffect(() => {
    localStorage.setItem('leadColumns', JSON.stringify(columns));
  }, [columns]);

  // Load active agents list for bulk assignment
  useEffect(() => {
    const fetchAgents = async () => {
      try {
        const res: any = await apiClient.get('/scraper/agents');
        if (res.success) {
          setAgents(res.data || []);
        }
      } catch (err) {
        console.error('Failed to load agents list', err);
      }
    };
    fetchAgents();
  }, []);

  const handleRefresh = async () => {
    await refresh();
    toast('Leads database synchronized.', 'info', 'Data Refreshed');
  };

  const handleSort = (field: string) => {
    // Maps standard table fields to our controller sortBy strings
    const fieldMap: Record<string, string> = {
      businessName: 'name',
      rating: 'rating',
      createdAt: 'newest',
      updatedAt: 'updated',
      category: 'category',
      status: 'status'
    };
    const mapped = fieldMap[field] || 'newest';
    setSortBy(sortBy === mapped ? 'oldest' : mapped);
    setPage(1);
  };

  // Toggle Single Row Selection
  const toggleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(rowId => rowId !== id) : [...prev, id]
    );
  };

  // Toggle Page Selection
  const toggleSelectPage = () => {
    const leadIds = leads.map(l => l._id);
    const allSelected = leadIds.every(id => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !leadIds.includes(id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...leadIds])));
    }
  };

  // Copy Lead ID Action
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast('Lead ID copied to clipboard.', 'success', 'Copied');
  };

  // Execute single lead deletion
  const handleDeleteLead = async (id: string) => {
    if (!window.confirm('Are you sure you want to permanently delete this lead?')) return;
    try {
      await apiClient.delete(`/leads/${id}`);
      toast('Lead removed from system.', 'success', 'Deleted');
      refresh();
    } catch (err: any) {
      toast(err.message || 'Failed to delete lead.', 'error', 'Error');
    }
  };

  // Execute bulk action deletion
  const handleBulkDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete all ${selectedIds.length} selected leads?`)) return;
    try {
      await Promise.all(selectedIds.map(id => apiClient.delete(`/leads/${id}`)));
      toast(`Removed ${selectedIds.length} leads successfully.`, 'success', 'Bulk Deleted');
      setSelectedIds([]);
      refresh();
    } catch (err: any) {
      toast(err.message || 'Bulk deletion failed.', 'error', 'Error');
    }
  };

  // Execute bulk agent assignment
  const handleBulkAssign = async () => {
    if (!assignedAgent) return;
    try {
      const res: any = await apiClient.post('/scraper/assign', {
        leadIds: selectedIds,
        agentId: assignedAgent
      });
      if (res.success) {
        toast(`Assigned ${selectedIds.length} leads to agent.`, 'success', 'Assigned');
        setSelectedIds([]);
        setBulkAssignOpen(false);
        refresh();
      }
    } catch (err: any) {
      toast(err.message || 'Bulk assignment failed.', 'error', 'Error');
    }
  };

  // Execute bulk status change
  const handleBulkStatusChange = async () => {
    if (!bulkStatus) return;
    try {
      await Promise.all(selectedIds.map(id => apiClient.patch(`/leads/${id}/status`, { status: bulkStatus })));
      toast(`Updated status to ${bulkStatus} for ${selectedIds.length} leads.`, 'success', 'Status Updated');
      setSelectedIds([]);
      setBulkStatusOpen(false);
      refresh();
    } catch (err: any) {
      toast(err.message || 'Status change failed.', 'error', 'Error');
    }
  };

  // Status Badge Renderer
  const renderStatusBadge = (status: string) => {
    const s = status?.toUpperCase() || 'NEW';
    const baseClass = "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold";
    switch (s) {
      case 'QUALIFIED':
        return <span className={`${baseClass} bg-sky-500/10 text-sky-500 border border-sky-500/20`}>QUALIFIED</span>;
      case 'INTERESTED':
        return <span className={`${baseClass} bg-status-interested/10 text-status-interested border border-status-interested/20`}>INTERESTED</span>;
      case 'LOST':
        return <span className={`${baseClass} bg-status-lost/10 text-status-lost border border-status-lost/20`}>LOST</span>;
      case 'FOLLOW_UP':
        return <span className={`${baseClass} bg-status-followup/10 text-status-followup border border-status-followup/20`}>FOLLOW UP</span>;
      case 'CONTACTED':
        return <span className={`${baseClass} bg-indigo-500/10 text-indigo-500 border border-indigo-500/20`}>CONTACTED</span>;
      default:
        return <span className={`${baseClass} bg-status-new/10 text-status-new border border-status-new/20`}>NEW</span>;
    }
  };

  // Apply Filter Drawer changes
  const applyLocalFilters = () => {
    setFilters(localFilters);
    setPage(1);
    setFilterDrawerOpen(false);
  };

  // Clear Filter Drawer changes
  const clearLocalFilters = () => {
    setLocalFilters({});
    resetFilters();
    setFilterDrawerOpen(false);
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-10 bg-card rounded-xl border border-card-border w-1/4" />
        <div className="h-12 bg-card rounded-xl border border-card-border w-full animate-pulse" />
        <div className="border border-card-border rounded-xl bg-card overflow-hidden">
          <div className="h-12 bg-muted/50 border-b border-card-border" />
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 border-b border-card-border/50 bg-card" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-12 border border-status-lost/20 bg-status-lost/5 rounded-xl text-center space-y-4 max-w-lg mx-auto">
        <ShieldAlert size={36} className="text-status-lost animate-bounce" />
        <h3 className="text-lg font-bold font-brand">Failed to Load Leads Data</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{error}</p>
        <button
          onClick={refresh}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-hover text-white text-sm font-semibold rounded-lg shadow-sm cursor-pointer"
        >
          <RefreshCw size={14} />
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* 1. Page Header & Actions Panel */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="text-left">
          <h2 className="text-xl font-bold font-brand tracking-tight">Leads Workstation</h2>
          <p className="text-xs text-muted-foreground">Manage and filter crawled business profiles.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button 
            onClick={() => toast('Exporting file...', 'info', 'CSV Export')}
            className="flex-1 sm:flex-initial inline-flex justify-center items-center gap-1.5 px-3 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg transition-colors"
          >
            Export CSV
          </button>
          <button 
            onClick={handleRefresh}
            className="p-2 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* 2. Search Toolbar, Column Toggle and Filters Button */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        
        {/* Search bar inputs */}
        <div className="relative w-full md:max-w-md text-left">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-muted-foreground">
            <Search size={16} />
          </span>
          <input
            type="text"
            placeholder="Search business name, categories, city, or phone..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-card-border rounded-lg text-xs bg-card focus:outline-none focus:border-primary transition-all"
          />
          {localSearch && (
            <button 
              onClick={() => setLocalSearch('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filters and Columns settings buttons */}
        <div className="flex gap-2.5 w-full sm:w-auto justify-end">
          
          {/* Column Visibility Selector dropdown */}
          <div className="relative">
            <button 
              onClick={() => setActiveRowMenu(activeRowMenu === 'cols' ? null : 'cols')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg transition-colors"
            >
              <EyeOff size={14} />
              Columns
            </button>

            {activeRowMenu === 'cols' && (
              <>
                <div onClick={() => setActiveRowMenu(null)} className="fixed inset-0 z-30" />
                <div className="absolute right-0 mt-2 w-48 rounded-xl border border-card-border bg-card shadow-lg p-2.5 space-y-2 z-40 text-left">
                  <div className="flex justify-between items-center pb-1.5 border-b border-card-border">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase">Toggle Columns</span>
                    <button 
                      onClick={() => setColumns(DEFAULT_COLUMNS)}
                      className="text-[9px] font-bold text-primary hover:underline"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {Object.keys(DEFAULT_COLUMNS).map((col) => (
                      <label key={col} className="flex items-center gap-2 p-1 hover:bg-muted rounded text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={!!(columns as any)[col]}
                          onChange={() => setColumns((prev: any) => ({ ...prev, [col]: !prev[col] }))}
                          className="rounded text-primary focus:ring-primary"
                        />
                        <span className="capitalize">{col.replace('Name', ' Name')}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <button 
            onClick={() => setFilterDrawerOpen(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 border rounded-lg text-xs font-semibold transition-colors ${
              Object.keys(filters).length > 0
                ? 'bg-primary/10 border-primary text-primary hover:bg-primary/20'
                : 'border-card-border hover:bg-muted text-muted-foreground'
            }`}
          >
            <SlidersHorizontal size={14} />
            Filters
            {Object.keys(filters).length > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[9px] font-bold bg-primary text-white rounded-full">
                {Object.keys(filters).length}
              </span>
            )}
          </button>

        </div>
      </div>

      {/* Quick Filter Presets Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-semibold">
        <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider flex-shrink-0 mr-1">Quick Filters:</span>
        
        <button
          onClick={() => { setFilters({}); setPage(1); }}
          className={`px-3 py-1 rounded-full text-xs transition-colors flex-shrink-0 ${
            Object.keys(filters).length === 0
              ? 'bg-primary text-white font-bold shadow-sm'
              : 'bg-card border border-card-border hover:bg-muted text-muted-foreground'
          }`}
        >
          All Active Leads
        </button>

        <button
          onClick={() => { setFilters({ hasWebsite: 'false' }); setPage(1); }}
          className={`px-3 py-1 rounded-full text-xs transition-colors flex-shrink-0 ${
            filters.hasWebsite === 'false'
              ? 'bg-primary text-white font-bold shadow-sm'
              : 'bg-card border border-card-border hover:bg-muted text-muted-foreground'
          }`}
        >
          🌐 Needs Website
        </button>

        <button
          onClick={() => { setFilters({ hasEmail: 'true' }); setPage(1); }}
          className={`px-3 py-1 rounded-full text-xs transition-colors flex-shrink-0 ${
            filters.hasEmail === 'true'
              ? 'bg-primary text-white font-bold shadow-sm'
              : 'bg-card border border-card-border hover:bg-muted text-muted-foreground'
          }`}
        >
          ✉️ Has Email
        </button>

        <button
          onClick={() => { setFilters({ hasPhone: 'true' }); setPage(1); }}
          className={`px-3 py-1 rounded-full text-xs transition-colors flex-shrink-0 ${
            filters.hasPhone === 'true'
              ? 'bg-primary text-white font-bold shadow-sm'
              : 'bg-card border border-card-border hover:bg-muted text-muted-foreground'
          }`}
        >
          📞 Has Phone
        </button>

        <button
          onClick={() => { setFilters({ rating: '4.0' }); setPage(1); }}
          className={`px-3 py-1 rounded-full text-xs transition-colors flex-shrink-0 ${
            filters.rating === '4.0'
              ? 'bg-primary text-white font-bold shadow-sm'
              : 'bg-card border border-card-border hover:bg-muted text-muted-foreground'
          }`}
        >
          ⭐ 4.0+ Rating
        </button>

        <button
          onClick={() => { setFilters({ source: 'Google Maps' }); setPage(1); }}
          className={`px-3 py-1 rounded-full text-xs transition-colors flex-shrink-0 ${
            filters.source === 'Google Maps'
              ? 'bg-primary text-white font-bold shadow-sm'
              : 'bg-card border border-card-border hover:bg-muted text-muted-foreground'
          }`}
        >
          📍 Google Maps
        </button>

        <button
          onClick={() => { setFilters({ source: 'JustDial' }); setPage(1); }}
          className={`px-3 py-1 rounded-full text-xs transition-colors flex-shrink-0 ${
            filters.source === 'JustDial'
              ? 'bg-primary text-white font-bold shadow-sm'
              : 'bg-card border border-card-border hover:bg-muted text-muted-foreground'
          }`}
        >
          ☎️ JustDial
        </button>
      </div>

      {/* 3. Bulk Action bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-primary/20 bg-primary/5 text-xs text-left animate-slide-in">
          <div className="flex items-center gap-2">
            <span className="font-bold text-foreground">{selectedIds.length} Selected Leads</span>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={() => { setBulkAssignOpen(true); setBulkStatusOpen(false); }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-primary/20 hover:bg-primary/10 rounded-lg text-[11px] font-bold text-primary transition-all"
            >
              <UserCheck size={12} /> Assign Agent
            </button>
            <button 
              onClick={() => { setBulkStatusOpen(true); setBulkAssignOpen(false); }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-primary/20 hover:bg-primary/10 rounded-lg text-[11px] font-bold text-primary transition-all"
            >
              <Check size={12} /> Change Status
            </button>
            <button 
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-status-lost/20 bg-status-lost/5 hover:bg-status-lost/15 rounded-lg text-[11px] font-bold text-status-lost transition-all"
            >
              <Trash size={12} /> Delete Selection
            </button>
            <button 
              onClick={() => setSelectedIds([])}
              className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Bulk Action: Assign Agent Modal Drawer inline */}
      {bulkAssignOpen && (
        <div className="p-4 border border-card-border bg-card rounded-xl text-left space-y-3 animate-slide-in">
          <div className="flex justify-between items-center pb-2 border-b border-card-border">
            <h4 className="text-xs font-bold text-foreground">Bulk Assign {selectedIds.length} Leads</h4>
            <button onClick={() => setBulkAssignOpen(false)} className="text-muted-foreground"><X size={14} /></button>
          </div>
          <div className="flex gap-3 max-w-md">
            <select
              value={assignedAgent}
              onChange={(e) => setAssignedAgent(e.target.value)}
              className="flex-1 p-2 border border-card-border rounded-lg text-xs bg-background focus:outline-none"
            >
              <option value="">Select Agent...</option>
              {agents.map((agent) => (
                <option key={agent._id} value={agent._id}>{agent.email}</option>
              ))}
            </select>
            <button
              onClick={handleBulkAssign}
              disabled={!assignedAgent}
              className="px-4 py-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-xs font-semibold rounded-lg shadow"
            >
              Confirm Assignment
            </button>
          </div>
        </div>
      )}

      {/* Bulk Action: Change Status Modal Drawer inline */}
      {bulkStatusOpen && (
        <div className="p-4 border border-card-border bg-card rounded-xl text-left space-y-3 animate-slide-in">
          <div className="flex justify-between items-center pb-2 border-b border-card-border">
            <h4 className="text-xs font-bold text-foreground">Bulk Change Status for {selectedIds.length} Leads</h4>
            <button onClick={() => setBulkStatusOpen(false)} className="text-muted-foreground"><X size={14} /></button>
          </div>
          <div className="flex gap-3 max-w-md">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="flex-1 p-2 border border-card-border rounded-lg text-xs bg-background focus:outline-none"
            >
              <option value="">Select Status...</option>
              <option value="NEW">NEW</option>
              <option value="CONTACTED">CONTACTED</option>
              <option value="QUALIFIED">QUALIFIED</option>
              <option value="INTERESTED">INTERESTED</option>
              <option value="FOLLOW_UP">FOLLOW UP</option>
              <option value="LOST">LOST</option>
            </select>
            <button
              onClick={handleBulkStatusChange}
              disabled={!bulkStatus}
              className="px-4 py-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white text-xs font-semibold rounded-lg shadow"
            >
              Update Statuses
            </button>
          </div>
        </div>
      )}

      {/* 4. Leads Data Table */}
      {leads.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center text-center space-y-3 border border-dashed border-card-border rounded-xl bg-card">
          <ShieldAlert size={36} className="text-muted-foreground/30 animate-pulse" />
          <h3 className="text-sm font-bold font-brand text-foreground">No leads matched search query</h3>
          <p className="text-xs text-muted-foreground">Adjust filters or search parameters to expand matching listings.</p>
          <button 
            onClick={clearLocalFilters}
            className="px-3.5 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          
          {/* DESKTOP TABLE VIEW */}
          <div className="hidden lg:block overflow-x-auto border border-card-border rounded-xl bg-card shadow-sm">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-muted/40 border-b border-card-border">
                  <th className="p-3.5 w-10 text-center">
                    <input 
                      type="checkbox"
                      checked={leads.length > 0 && leads.every(l => selectedIds.includes(l._id))}
                      onChange={toggleSelectPage}
                      className="rounded text-primary focus:ring-primary cursor-pointer"
                    />
                  </th>
                  {columns.businessName && (
                    <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground" onClick={() => handleSort('businessName')}>
                      <div className="flex items-center gap-1">Business Name <ArrowUpDown size={12} /></div>
                    </th>
                  )}
                  {columns.category && (
                    <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground" onClick={() => handleSort('category')}>
                      <div className="flex items-center gap-1">Category <ArrowUpDown size={12} /></div>
                    </th>
                  )}
                  {columns.phone && <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider">Phone</th>}
                  {columns.email && <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider">Email</th>}
                  {columns.website && <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider">Website</th>}
                  {columns.city && <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider">City</th>}
                  {columns.source && <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider">Source</th>}
                  {columns.rating && (
                    <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground" onClick={() => handleSort('rating')}>
                      <div className="flex items-center gap-1">Rating <ArrowUpDown size={12} /></div>
                    </th>
                  )}
                  {columns.status && (
                    <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground" onClick={() => handleSort('status')}>
                      <div className="flex items-center gap-1">Status <ArrowUpDown size={12} /></div>
                    </th>
                  )}
                  {columns.createdAt && (
                    <th className="p-3.5 font-bold text-muted-foreground uppercase tracking-wider cursor-pointer hover:text-foreground" onClick={() => handleSort('createdAt')}>
                      <div className="flex items-center gap-1">Date Scraped <ArrowUpDown size={12} /></div>
                    </th>
                  )}
                  {columns.actions && <th className="p-3.5 text-center font-bold text-muted-foreground uppercase tracking-wider">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {leads.map((lead) => (
                  <tr 
                    key={lead._id}
                    className={`hover:bg-muted/20 transition-all ${selectedIds.includes(lead._id) ? 'bg-primary/5' : ''}`}
                  >
                    <td className="p-3 text-center">
                      <input 
                        type="checkbox"
                        checked={selectedIds.includes(lead._id)}
                        onChange={() => toggleSelectRow(lead._id)}
                        className="rounded text-primary focus:ring-primary cursor-pointer"
                      />
                    </td>
                    {columns.businessName && (
                      <td className="p-3 font-bold text-foreground max-w-[200px] truncate hover:text-primary cursor-pointer" onClick={() => navigate(`/leads/${lead._id}`)}>
                        {lead.businessName}
                      </td>
                    )}
                    {columns.category && <td className="p-3 text-muted-foreground truncate max-w-[120px]">{lead.category || 'N/A'}</td>}
                    {columns.phone && <td className="p-3 text-muted-foreground font-medium">{lead.phone || 'N/A'}</td>}
                    {columns.email && <td className="p-3 text-muted-foreground truncate max-w-[150px]">{lead.email || 'N/A'}</td>}
                    {columns.website && (
                      <td className="p-3">
                        {lead.website ? (
                          <a href={lead.website} target="_blank" rel="noreferrer" className="text-primary hover:underline inline-flex items-center gap-1 font-semibold truncate max-w-[130px]">
                            {lead.website.replace(/(^\w+:|^)\/\//, '')} <ExternalLink size={10} />
                          </a>
                        ) : 'N/A'}
                      </td>
                    )}
                    {columns.city && <td className="p-3 text-muted-foreground">{lead.city || 'N/A'}</td>}
                    {columns.source && (
                      <td className="p-3">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                          lead.source === 'Google Maps' ? 'bg-primary/10 text-primary' : 'bg-sky-500/10 text-sky-500'
                        }`}>
                          {lead.source}
                        </span>
                      </td>
                    )}
                    {columns.rating && <td className="p-3 font-bold text-foreground">{lead.rating ? `⭐ ${lead.rating}` : 'N/A'}</td>}
                    {columns.status && <td className="p-3">{renderStatusBadge(lead.status)}</td>}
                    {columns.createdAt && (
                      <td className="p-3 text-muted-foreground">
                        {new Date(lead.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </td>
                    )}
                    {columns.actions && (
                      <td className="p-3 text-center relative">
                        <button 
                          onClick={() => setActiveRowMenu(activeRowMenu === lead._id ? null : lead._id)}
                          className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <MoreVertical size={14} />
                        </button>

                        {activeRowMenu === lead._id && (
                          <>
                            <div onClick={() => setActiveRowMenu(null)} className="fixed inset-0 z-30" />
                            <div className="absolute right-3 mt-1 w-44 rounded-xl border border-card-border bg-card shadow-lg p-2 space-y-1.5 z-40 text-left">
                              <button 
                                onClick={() => { setActiveRowMenu(null); navigate(`/leads/${lead._id}`); }}
                                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground"
                              >
                                <Eye size={12} /> View Details
                              </button>
                              <button 
                                onClick={() => { setActiveRowMenu(null); copyToClipboard(lead._id); }}
                                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground"
                              >
                                <Copy size={12} /> Copy ID
                              </button>
                              {lead.website && (
                                <a 
                                  href={lead.website} 
                                  target="_blank" 
                                  rel="noreferrer"
                                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground"
                                >
                                  <ExternalLink size={12} /> Open Website
                                </a>
                              )}
                              {lead.phone && (
                                <a 
                                  href={`tel:${lead.phone}`}
                                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground"
                                >
                                  <Phone size={12} /> Call Phone
                                </a>
                              )}
                              {lead.email && (
                                <a 
                                  href={`mailto:${lead.email}`}
                                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground"
                                >
                                  <Mail size={12} /> Send Email
                                </a>
                              )}
                              <button 
                                onClick={() => { setActiveRowMenu(null); handleDeleteLead(lead._id); }}
                                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-status-lost/10 text-xs font-semibold text-status-lost"
                              >
                                <Trash2 size={12} /> Delete Lead
                              </button>
                            </div>
                          </>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* TABLE FOR MOBILE SCREENS (CARD LIST GRIDS) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {leads.map((lead) => (
              <div 
                key={lead._id}
                className="bg-card border border-card-border p-4 rounded-xl shadow-sm space-y-4 text-left relative"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1 max-w-[80%]">
                    <h3 
                      onClick={() => navigate(`/leads/${lead._id}`)}
                      className="font-bold text-foreground truncate hover:text-primary cursor-pointer"
                    >
                      {lead.businessName}
                    </h3>
                    <p className="text-[10px] text-muted-foreground">{lead.category || 'No Category'}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(lead._id)}
                    onChange={() => toggleSelectRow(lead._id)}
                    className="rounded text-primary focus:ring-primary cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">City:</span>
                    <span className="font-semibold text-foreground">{lead.city || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Phone:</span>
                    <span className="font-semibold text-foreground">{lead.phone || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Rating:</span>
                    <span className="font-semibold text-foreground">{lead.rating ? `⭐ ${lead.rating}` : 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Source:</span>
                    <span className="font-semibold text-foreground">{lead.source}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-card-border">
                  {renderStatusBadge(lead.status)}
                  
                  <div className="flex items-center gap-2">
                    {lead.phone && (
                      <a href={`tel:${lead.phone}`} className="p-1.5 border border-card-border rounded-lg text-muted-foreground hover:text-foreground">
                        <Phone size={12} />
                      </a>
                    )}
                    {lead.website && (
                      <a href={lead.website} target="_blank" rel="noreferrer" className="p-1.5 border border-card-border rounded-lg text-muted-foreground hover:text-foreground">
                        <ExternalLink size={12} />
                      </a>
                    )}
                    <button 
                      onClick={() => handleDeleteLead(lead._id)}
                      className="p-1.5 border border-card-border rounded-lg text-status-lost hover:bg-status-lost/10"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 5. Pagination Footer */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-3 border-t border-card-border">
            <div className="text-xs text-muted-foreground font-semibold">
              Showing <span className="text-foreground">{((pagination.page - 1) * pagination.limit) + 1}</span>–
              <span className="text-foreground">{Math.min(pagination.page * pagination.limit, pagination.totalItems)}</span> of{' '}
              <span className="text-foreground">{pagination.totalItems}</span> Leads
            </div>

            <div className="flex items-center gap-4">
              {/* Limit Selector */}
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <span className="text-muted-foreground">Rows per page:</span>
                <select
                  value={pagination.limit}
                  onChange={(e) => setLimit(Number(e.target.value))}
                  className="p-1.5 border border-card-border rounded-lg bg-card text-xs font-bold focus:outline-none"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-1">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setPage(1)}
                  className="p-2 border border-card-border rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronsLeft size={14} />
                </button>
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => setPage(pagination.page - 1)}
                  className="p-2 border border-card-border rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="text-xs font-bold px-2">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage(pagination.page + 1)}
                  className="p-2 border border-card-border rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronRight size={14} />
                </button>
                <button
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage(pagination.totalPages)}
                  className="p-2 border border-card-border rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                >
                  <ChevronsRight size={14} />
                </button>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* ================================================== */}
      {/* 5. FILTER SLIDING DRAWER SYSTEM                    */}
      {/* ================================================== */}
      {filterDrawerOpen && (
        <div className="fixed inset-y-0 right-0 z-50 flex pl-10 max-w-full">
          <div onClick={() => setFilterDrawerOpen(false)} className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
          
          <div className="relative w-screen max-w-md bg-card border-l border-card-border flex flex-col shadow-2xl animate-slide-in">
            {/* Header */}
            <div className="h-16 flex justify-between items-center px-6 border-b border-card-border">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-primary" />
                <h3 className="text-sm font-bold font-brand tracking-wider">Database Filters</h3>
              </div>
              <button 
                onClick={() => setFilterDrawerOpen(false)}
                className="p-1 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            {/* Fields list */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-left text-xs font-semibold text-muted-foreground">
              
              {/* Lead Status */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">CRM Status</label>
                <select
                  value={localFilters.status || ''}
                  onChange={(e) => setLocalFilters(prev => ({ ...prev, status: e.target.value || undefined }))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                >
                  <option value="">All Statuses</option>
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="QUALIFIED">QUALIFIED</option>
                  <option value="INTERESTED">INTERESTED</option>
                  <option value="FOLLOW_UP">FOLLOW UP</option>
                  <option value="LOST">LOST</option>
                </select>
              </div>

              {/* Source */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Scraper Source</label>
                <select
                  value={localFilters.source || ''}
                  onChange={(e) => setLocalFilters(prev => ({ ...prev, source: e.target.value || undefined }))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                >
                  <option value="">All Sources</option>
                  <option value="Google Maps">Google Maps</option>
                  <option value="JustDial">JustDial</option>
                </select>
              </div>

              {/* City */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">City Location</label>
                <input
                  type="text"
                  placeholder="e.g. Bangalore"
                  value={localFilters.city || ''}
                  onChange={(e) => setLocalFilters(prev => ({ ...prev, city: e.target.value || undefined }))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Business Category</label>
                <input
                  type="text"
                  placeholder="e.g. Gym"
                  value={localFilters.category || ''}
                  onChange={(e) => setLocalFilters(prev => ({ ...prev, category: e.target.value || undefined }))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                />
              </div>

              {/* Has Website */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Website Linked</label>
                <select
                  value={localFilters.hasWebsite || ''}
                  onChange={(e) => setLocalFilters(prev => ({ ...prev, hasWebsite: e.target.value || undefined }))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                >
                  <option value="">No Filter</option>
                  <option value="true">Has Website</option>
                  <option value="false">Does Not Have Website</option>
                </select>
              </div>

              {/* Has Email */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Email Address Linked</label>
                <select
                  value={localFilters.hasEmail || ''}
                  onChange={(e) => setLocalFilters(prev => ({ ...prev, hasEmail: e.target.value || undefined }))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                >
                  <option value="">No Filter</option>
                  <option value="true">Has Email</option>
                  <option value="false">Does Not Have Email</option>
                </select>
              </div>

              {/* Has Phone */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Phone Number Linked</label>
                <select
                  value={localFilters.hasPhone || ''}
                  onChange={(e) => setLocalFilters(prev => ({ ...prev, hasPhone: e.target.value || undefined }))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                >
                  <option value="">No Filter</option>
                  <option value="true">Has Phone Number</option>
                  <option value="false">Does Not Have Phone</option>
                </select>
              </div>

              {/* Minimum Rating */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Minimum Star Rating</label>
                <select
                  value={localFilters.rating || ''}
                  onChange={(e) => setLocalFilters(prev => ({ ...prev, rating: e.target.value || undefined }))}
                  className="w-full p-2 border border-card-border rounded-lg bg-background text-foreground focus:outline-none"
                >
                  <option value="">No Filter</option>
                  <option value="4.0">⭐ 4.0 & Up</option>
                  <option value="3.0">⭐ 3.0 & Up</option>
                  <option value="2.0">⭐ 2.0 & Up</option>
                </select>
              </div>

            </div>

            {/* Actions */}
            <div className="p-6 border-t border-card-border grid grid-cols-2 gap-3 bg-muted/20">
              <button 
                onClick={clearLocalFilters}
                className="w-full py-2.5 border border-card-border hover:bg-muted text-xs font-semibold rounded-lg transition-colors"
              >
                Clear All
              </button>
              <button 
                onClick={applyLocalFilters}
                className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-lg transition-colors shadow"
              >
                Apply Filters
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default LeadList;
