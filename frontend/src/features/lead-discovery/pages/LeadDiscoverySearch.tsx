import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, AlertTriangle, ArrowUpDown, ChevronLeft, ChevronRight, 
  Filter, Settings2, CheckCircle, Info, X, MapPin, Phone, 
  Mail, Globe, Star, Clock, UserCheck, Play 
} from 'lucide-react';
import useLeadDiscovery, { DiscoveredLead, ImportSummary } from '../../../hooks/useLeadDiscovery';
import { useToast } from '../../../components/Toast';

const PROVIDERS = [
  { id: 'GoogleMaps', name: 'Google Maps Scraper', active: true },
  { id: 'JustDial', name: 'JustDial Scraper', active: true },
  { id: 'IndiaMART', name: 'IndiaMART Crawler', active: false, badge: 'Coming Soon' },
  { id: 'Sulekha', name: 'Sulekha Connector', active: false, badge: 'Coming Soon' },
  { id: 'Yelp', name: 'Yelp Scraper', active: false, badge: 'Coming Soon' },
  { id: 'YellowPages', name: 'Yellow Pages Scraper', active: false, badge: 'Coming Soon' }
];

const LeadDiscoverySearch: React.FC = () => {
  const { toast } = useToast();
  const { startSearch, getJobStatus, fetchJobResults, importLeads } = useLeadDiscovery();
  
  // Search Form State
  const [source, setSource] = useState<'GoogleMaps' | 'JustDial'>('GoogleMaps');
  const [category, setCategory] = useState('');
  const [keyword, setKeyword] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const country = 'India';
  const [postalCode, setPostalCode] = useState('');
  const [radius, setRadius] = useState('10');
  const [maxResults, setMaxResults] = useState('50');
  const [minRating, setMinRating] = useState('0');
  const [hasWebsite, setHasWebsite] = useState(false);
  const [hasEmail, setHasEmail] = useState(false);
  const [hasPhone, setHasPhone] = useState(false);

  // Live Scraping Progress State
  const [runningJobId, setRunningJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [businessesFound, setBusinessesFound] = useState(0);
  const [businessesProcessed, setBusinessesProcessed] = useState(0);
  const [currentScrapingName, setCurrentScrapingName] = useState('');
  const [elapsedTime, setElapsedTime] = useState(0);
  const [eta, setEta] = useState('');
  const statusPollRef = useRef<any>(null);
  const timerRef = useRef<any>(null);

  // Results State
  const [resultsList, setResultsList] = useState<DiscoveredLead[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loadingResults, setLoadingResults] = useState(false);

  // Table State
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [leadsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState<'name' | 'rating' | 'date'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Advanced filters state
  const [showFilters, setShowFilters] = useState(false);
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterSource, setFilterSource] = useState('All');
  const [filterCity, setFilterCity] = useState('All');
  const [filterRating, setFilterRating] = useState('All');
  const [filterWebsite, setFilterWebsite] = useState('All');
  const [filterEmail, setFilterEmail] = useState('All');
  const [filterPhone, setFilterPhone] = useState('All');
  const [filterImported, setFilterImported] = useState('All');

  // Preview Drawer State
  const [previewLead, setPreviewLead] = useState<DiscoveredLead | null>(null);

  // Import Dialog State
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [mergeStrategy, setMergeStrategy] = useState<'skip' | 'merge'>('skip');
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);

  // Clear Form
  const handleClear = () => {
    setCategory('');
    setKeyword('');
    setCity('');
    setState('');
    setPostalCode('');
    setRadius('10');
    setMaxResults('50');
    setMinRating('0');
    setHasWebsite(false);
    setHasEmail(false);
    setHasPhone(false);
  };

  // Start Scrape
  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category && !keyword) {
      toast('Please enter a business category or search keyword.', 'error', 'Validation Error');
      return;
    }

    try {
      const searchParams = {
        name: `${source === 'GoogleMaps' ? 'GMaps' : 'JustDial'} - ${category || keyword} in ${city || 'India'}`,
        keyword: keyword || category,
        category: category,
        city: city,
        state: state,
        country: country,
        postalCode: postalCode,
        radius: parseInt(radius) || 10,
        maxResults: maxResults !== '' ? (parseInt(maxResults) || 0) : 0,
        minRating: parseFloat(minRating) || 0,
        hasWebsite,
        hasEmail,
        hasPhone
      };

      const jobId = await startSearch(source, searchParams);
      if (jobId) {
        setRunningJobId(jobId);
        setProgress(0);
        setBusinessesFound(0);
        setBusinessesProcessed(0);
        setCurrentScrapingName('Initializing connections...');
        setElapsedTime(0);
        setEta('Calculating...');
        toast('Scraping task initialized successfully.', 'success', 'Search Started');

        // Start elapsed timer
        timerRef.current = setInterval(() => {
          setElapsedTime(prev => prev + 1);
        }, 1000);

        // Start status poller
        pollStatus(jobId);
      }
    } catch (err: any) {
      toast(err.message || 'Failed to start scraping task.', 'error', 'Error');
    }
  };

  // Poll Scraper Status
  const pollStatus = (jobId: string) => {
    statusPollRef.current = setInterval(async () => {
      const statusData = await getJobStatus(jobId, source);
      if (statusData) {
        setProgress(statusData.progress || 0);
        setBusinessesFound(statusData.foundCount || statusData.resultCount || 0);
        setBusinessesProcessed(statusData.processedCount || 0);
        
        if (statusData.currentBusiness) {
          setCurrentScrapingName(statusData.currentBusiness);
        }

        // Calculate ETA
        if (statusData.progress > 0) {
          const remaining = 100 - statusData.progress;
          const timePerPct = elapsedTime / statusData.progress;
          const remainingTime = Math.round(remaining * timePerPct);
          const mins = Math.floor(remainingTime / 60);
          const secs = remainingTime % 60;
          setEta(`${mins}m ${secs}s`);
        }

        if (statusData.status === 'done' || statusData.status === 'completed') {
          clearIntervals();
          toast('Scraper finished. Fetching records...', 'success', 'Task Done');
          fetchResults(jobId);
        } else if (statusData.status === 'error' || statusData.status === 'failed') {
          clearIntervals();
          toast(statusData.error || 'Scraper encountered a critical error.', 'error', 'Scraper Failed');
          setRunningJobId(null);
        }
      }
    }, 2000);
  };

  const clearIntervals = () => {
    if (statusPollRef.current) clearInterval(statusPollRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
  };

  useEffect(() => {
    return () => clearIntervals();
  }, []);

  // Fetch Results after scrape completed
  const fetchResults = async (jobId: string) => {
    setLoadingResults(true);
    try {
      const data = await fetchJobResults(jobId, source);
      setResultsList(data || []);
      setRunningJobId(null);
      setSelectedIds([]);
    } catch (err) {
      toast('Failed to load scraper results.', 'error', 'Sync Error');
      setRunningJobId(null);
    } finally {
      setLoadingResults(false);
    }
  };

  // Bulk Import Trigger
  const handleBulkImport = async () => {
    if (selectedIds.length === 0) {
      toast('Please select at least one lead to import.', 'error', 'No Leads Selected');
      return;
    }
    setImportSummary(null);
    setShowImportDialog(true);
  };

  const executeImport = async () => {
    setImporting(true);
    try {
      const summary = await importLeads(selectedIds, mergeStrategy);
      setImportSummary(summary);
      toast('Selected discovery records imported successfully.', 'success', 'Import Done');
      
      // Update local results list to mark imported
      setResultsList(prev => prev.map(r => selectedIds.includes(r._id) ? { ...r, isImported: true } : r));
      setSelectedIds([]);
    } catch (err) {
      toast('Import operation encountered an error.', 'error', 'Import Failed');
    } finally {
      setImporting(false);
    }
  };

  // Export Results
  const handleExport = (format: 'CSV' | 'JSON') => {
    if (resultsList.length === 0) return;
    const leadsToExport = selectedIds.length > 0 
      ? resultsList.filter(r => selectedIds.includes(r._id)) 
      : resultsList;

    if (format === 'CSV') {
      const headers = ['Business Name', 'Category', 'Rating', 'Phone', 'Email', 'Website', 'Address', 'City', 'Source', 'Imported'];
      const rows = leadsToExport.map(l => [
        `"${l.businessName.replace(/"/g, '""')}"`,
        `"${(l.category || '').replace(/"/g, '""')}"`,
        l.rating || 'N/A',
        l.phone || 'N/A',
        l.email || 'N/A',
        l.website || 'N/A',
        `"${(l.address || '').replace(/"/g, '""')}"`,
        l.city || 'N/A',
        l.source,
        l.isImported ? 'TRUE' : 'FALSE'
      ]);
      const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `discovered_leads_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const jsonContent = JSON.stringify(leadsToExport, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `discovered_leads_${Date.now()}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    toast(`Exported ${leadsToExport.length} records in ${format} format.`, 'success', 'Export Success');
  };

  // Toggle selection
  const handleSelectRow = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(rowId => rowId !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectedIds.length === paginatedLeads.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedLeads.map(l => l._id));
    }
  };

  // Sorting
  const requestSort = (key: 'name' | 'rating' | 'date') => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortBy === key && sortOrder === 'asc') {
      direction = 'desc';
    }
    setSortBy(key);
    setSortOrder(direction);
  };

  // Filter lists options
  const uniqueCategories = ['All', ...new Set(resultsList.map(r => r.category).filter(Boolean))];
  const uniqueCities = ['All', ...new Set(resultsList.map(r => r.city).filter(Boolean))];

  // Apply Search Query & Advanced Filters
  const filteredLeads = resultsList.filter(lead => {
    // 1. Search Query
    const query = searchQuery.toLowerCase();
    const matchesSearch = 
      lead.businessName.toLowerCase().includes(query) ||
      (lead.category && lead.category.toLowerCase().includes(query)) ||
      (lead.phone && lead.phone.includes(query)) ||
      (lead.city && lead.city.toLowerCase().includes(query));

    if (!matchesSearch) return false;

    // 2. Filters
    if (filterCategory !== 'All' && lead.category !== filterCategory) return false;
    if (filterSource !== 'All' && lead.source !== filterSource) return false;
    if (filterCity !== 'All' && lead.city !== filterCity) return false;
    
    if (filterRating !== 'All') {
      const minVal = parseFloat(filterRating);
      if (lead.rating && parseFloat(lead.rating) < minVal) return false;
    }

    if (filterWebsite === 'Yes' && !lead.website) return false;
    if (filterWebsite === 'No' && lead.website) return false;

    if (filterEmail === 'Yes' && !lead.email) return false;
    if (filterEmail === 'No' && lead.email) return false;

    if (filterPhone === 'Yes' && !lead.phone) return false;
    if (filterPhone === 'No' && lead.phone) return false;

    if (filterImported === 'Imported' && !lead.isImported) return false;
    if (filterImported === 'New' && lead.isImported) return false;

    return true;
  });

  // Sort Leads
  const sortedLeads = [...filteredLeads].sort((a, b) => {
    if (sortBy === 'name') {
      return sortOrder === 'asc' 
        ? a.businessName.localeCompare(b.businessName)
        : b.businessName.localeCompare(a.businessName);
    }
    if (sortBy === 'rating') {
      const valA = parseFloat(a.rating || '0');
      const valB = parseFloat(b.rating || '0');
      return sortOrder === 'asc' ? valA - valB : valB - valA;
    }
    // Default sorting by date / scrapedAt
    const dateA = new Date(a.scrapedAt).getTime();
    const dateB = new Date(b.scrapedAt).getTime();
    return sortOrder === 'asc' ? dateA - dateB : dateB - dateA;
  });

  // Pagination
  const indexOfLastLead = currentPage * leadsPerPage;
  const indexOfFirstLead = indexOfLastLead - leadsPerPage;
  const paginatedLeads = sortedLeads.slice(indexOfFirstLead, indexOfLastLead);
  const totalPages = Math.ceil(sortedLeads.length / leadsPerPage);

  // Duplicate Check logic helper
  const getDuplicateBadge = (lead: DiscoveredLead) => {
    if (lead.isImported) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-status-interested/10 text-status-interested">
          <UserCheck size={9} /> Already Imported
        </span>
      );
    }
    
    // Checks if there are other leads in results list with same phone/email/website that are imported
    const isDuplicate = resultsList.some(r => 
      r._id !== lead._id && 
      r.isImported && 
      ((lead.phone && r.phone === lead.phone) || 
       (lead.email && r.email === lead.email) || 
       (lead.website && r.website === lead.website))
    );

    if (isDuplicate) {
      return (
        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-status-lost/10 text-status-lost">
          <AlertTriangle size={9} /> Possible Duplicate
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold bg-primary/10 text-primary">
        New Lead
      </span>
    );
  };

  // Mock Quality Score index generator
  const getQualityScore = (lead: DiscoveredLead) => {
    let score = 30;
    if (lead.rating && parseFloat(lead.rating) >= 4) score += 20;
    if (lead.website) score += 25;
    if (lead.email) score += 15;
    if (lead.phone) score += 10;
    
    return (
      <span className={`font-bold ${
        score >= 80 ? 'text-status-interested' :
        score >= 50 ? 'text-primary' :
        'text-muted-foreground'
      }`}>{score}/100</span>
    );
  };

  return (
    <div className="space-y-6 text-left animate-slide-in">
      
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold font-brand tracking-tight flex items-center gap-2">
          New Lead Discovery Scraper
        </h2>
        <p className="text-xs text-muted-foreground font-semibold">
          Configure keywords, launch scraper bots, review contact details, and import records into the CRM.
        </p>
      </div>

      {/* 24/7 Autonomous System Status Banner */}
      <div className="bg-emerald-500/10 border border-emerald-500/20 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="font-bold text-foreground">24/7 Autonomous Pipeline Active</span>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-medium text-muted-foreground">
          <span className="flex items-center gap-1">🌐 VPS Engine: <strong className="text-emerald-500">Full City Grid</strong></span>
          <span className="flex items-center gap-1">⚡ Worker: <strong className="text-emerald-500">Raw Pool Active</strong></span>
          <span className="flex items-center gap-1">✉️ Multi-SMTP: <strong className="text-emerald-500">Pool Jitter On</strong></span>
        </div>
      </div>

      {/* Grid columns: Form (left) / Running progress (right or inline) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Search Form */}
        <div className="lg:col-span-1 bg-card border border-card-border p-5 rounded-xl shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Settings2 size={14} className="text-primary" />
            Search Configurations
          </h3>

          <form onSubmit={handleSearchSubmit} className="space-y-4 text-xs font-semibold">
            {/* Scraper Provider */}
            <div className="space-y-1.5">
              <label className="text-muted-foreground">Scraper Source</label>
              <div className="grid grid-cols-2 gap-2">
                {PROVIDERS.map(prov => (
                  <button
                    key={prov.id}
                    type="button"
                    disabled={!prov.active}
                    onClick={() => {
                      if (prov.id === 'GoogleMaps' || prov.id === 'JustDial') {
                        setSource(prov.id);
                      }
                    }}
                    className={`py-2 px-3 rounded-lg border font-bold text-center cursor-pointer transition-all relative ${
                      !prov.active ? 'opacity-40 cursor-not-allowed border-card-border text-muted-foreground bg-muted/20' :
                      source === prov.id
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-card-border hover:bg-muted text-muted-foreground'
                    }`}
                  >
                    {prov.name.replace(' Scraper', '').replace(' Crawler', '').replace(' Connector', '')}
                    {!prov.active && (
                      <span className="absolute -top-1.5 -right-1 bg-primary text-white text-[7px] px-1 rounded-full scale-90 font-black">
                        Soon
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Keyword / Category */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-muted-foreground">Business Category</label>
                <input
                  type="text"
                  placeholder="e.g. Salons, Hotels"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-card-border rounded-lg bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-muted-foreground">Search Keyword</label>
                <input
                  type="text"
                  placeholder="e.g. Spa, Hair salon"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="w-full px-3 py-2 border border-card-border rounded-lg bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {/* Location (City / State) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-muted-foreground">City</label>
                <input
                  type="text"
                  placeholder="e.g. Mumbai"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 border border-card-border rounded-lg bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-muted-foreground">State</label>
                <input
                  type="text"
                  placeholder="e.g. Maharashtra"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full px-3 py-2 border border-card-border rounded-lg bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {/* Radius / Max Results */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-muted-foreground flex justify-between">
                  <span>Coverage Scope</span>
                  <span className="text-[10px] text-emerald-500 font-bold">Auto City Boundary</span>
                </label>
                <input
                  type="text"
                  readOnly
                  value="Whole City Bounding Box"
                  className="w-full px-3 py-2 border border-card-border rounded-lg bg-muted text-muted-foreground text-xs font-semibold"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-muted-foreground flex justify-between">
                  <span>Max Results</span>
                  <span className="text-[10px] text-primary font-bold">Leave empty for Full City</span>
                </label>
                <input
                  type="number"
                  placeholder="Full City (All)"
                  value={maxResults}
                  onChange={(e) => setMaxResults(e.target.value)}
                  className="w-full px-3 py-2 border border-card-border rounded-lg bg-background text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            {/* Filter requirements (Web/Email/Phone) */}
            <div className="space-y-2 pt-1.5">
              <label className="text-muted-foreground block">Data Filters</label>
              <div className="flex flex-wrap gap-4 text-xs font-semibold text-foreground">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasWebsite}
                    onChange={(e) => setHasWebsite(e.target.checked)}
                    className="rounded border-card-border text-primary focus:ring-primary"
                  />
                  Has Website
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasEmail}
                    onChange={(e) => setHasEmail(e.target.checked)}
                    className="rounded border-card-border text-primary focus:ring-primary"
                  />
                  Has Email
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasPhone}
                    onChange={(e) => setHasPhone(e.target.checked)}
                    className="rounded border-card-border text-primary focus:ring-primary"
                  />
                  Has Phone
                </label>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={!!runningJobId}
                className="flex-1 inline-flex justify-center items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white font-bold rounded-lg cursor-pointer transition-colors"
              >
                <Play size={12} /> Start Scrape
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-2 border border-card-border hover:bg-muted text-muted-foreground font-bold rounded-lg cursor-pointer transition-colors"
              >
                Clear
              </button>
            </div>

          </form>
        </div>

        {/* Right Side: Progress Indicator OR Search Guide */}
        <div className="lg:col-span-2 bg-card border border-card-border rounded-xl p-5 shadow-sm flex flex-col justify-between min-h-[300px]">
          
          {runningJobId ? (
            /* Live Scraping Progress Panel */
            <div className="space-y-6 flex-1 flex flex-col justify-center text-xs">
              <div className="space-y-2 text-center">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary font-bold animate-pulse text-[10px]">
                  Scraping In Progress ({source === 'GoogleMaps' ? 'Google Maps' : 'JustDial'})
                </span>
                <h4 className="text-sm font-bold text-foreground max-w-md mx-auto truncate">
                  {currentScrapingName || 'Connecting to scraper bot services...'}
                </h4>
              </div>

              {/* Progress bar */}
              <div className="space-y-1.5 max-w-md mx-auto w-full">
                <div className="flex justify-between font-bold text-muted-foreground text-[10px]">
                  <span>Progress: {progress}%</span>
                  <span>ETA: {eta}</span>
                </div>
                <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary rounded-full transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Counter grids */}
              <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto text-center border-t border-card-border pt-4">
                <div className="space-y-0.5">
                  <p className="text-[9px] font-bold text-muted-foreground uppercase">Found</p>
                  <p className="text-xl font-extrabold text-foreground font-brand">{businessesFound}</p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[9px] font-bold text-muted-foreground uppercase">Processed</p>
                  <p className="text-xl font-extrabold text-foreground font-brand">{businessesProcessed}</p>
                </div>
                <div className="space-y-0.5">
                  <p className="text-[9px] font-bold text-muted-foreground uppercase">Elapsed Time</p>
                  <p className="text-xl font-extrabold text-foreground font-brand">
                    {Math.floor(elapsedTime / 60)}m {elapsedTime % 60}s
                  </p>
                </div>
              </div>
            </div>
          ) : (
            /* Idle Screen / Guide */
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
              <CompassIcon />
              <h4 className="text-sm font-bold text-foreground font-brand">Lead Scraper Panel</h4>
              <p className="text-xs text-muted-foreground max-w-md leading-relaxed">
                Configure your search terms on the left. The scraper bot will crawl business directories, extract addresses, scrape websites for contact email vectors, and output raw lists.
              </p>
            </div>
          )}

          <div className="border-t border-card-border pt-3 mt-3 flex justify-between items-center text-[10px] text-muted-foreground font-semibold">
            <span className="flex items-center gap-1"><Info size={11} /> Concurrency Level: <span className="text-foreground font-bold">15 threads</span></span>
            <span className="flex items-center gap-1">Timeout: <span className="text-foreground font-bold">30s</span></span>
          </div>

        </div>

      </div>

      {/* 5. Results Panel */}
      <div className="bg-card border border-card-border rounded-xl shadow-sm p-5 space-y-4">
        
        {/* Results Header Toolbar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Discovered Output Results ({sortedLeads.length} leads)
            </h3>
            {selectedIds.length > 0 && (
              <span className="text-[10px] font-bold bg-primary/10 text-primary px-2.5 py-0.5 rounded-full">
                {selectedIds.length} Selected
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold w-full md:w-auto">
            {/* Search Input */}
            <input
              type="text"
              placeholder="Search results table..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-1.5 border border-card-border rounded-lg bg-background text-foreground text-xs focus:outline-none w-full md:w-48"
            />
            {/* Advanced Filter Toggle */}
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 border border-card-border hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground cursor-pointer flex items-center gap-1.5 transition-colors ${
                showFilters ? 'bg-primary/5 border-primary text-primary' : ''
              }`}
            >
              <Filter size={13} /> Filters
            </button>
            {/* Bulk Import */}
            <button 
              onClick={handleBulkImport}
              disabled={selectedIds.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-status-interested hover:bg-status-interested-hover disabled:bg-status-interested/50 text-white font-bold rounded-lg cursor-pointer transition-colors shadow-sm disabled:cursor-not-allowed"
            >
              <CheckCircle size={13} /> Import to CRM
            </button>
            {/* Export Menu */}
            <div className="flex border border-card-border rounded-lg overflow-hidden">
              <button 
                onClick={() => handleExport('CSV')}
                disabled={resultsList.length === 0}
                className="p-2 bg-card hover:bg-muted border-r border-card-border text-muted-foreground hover:text-foreground cursor-pointer"
              >
                CSV
              </button>
              <button 
                onClick={() => handleExport('JSON')}
                disabled={resultsList.length === 0}
                className="p-2 bg-card hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
              >
                JSON
              </button>
            </div>
          </div>
        </div>

        {/* Filters Drawer Dropdown */}
        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3 p-4 bg-muted/20 border border-card-border rounded-xl text-[10px] font-semibold text-muted-foreground animate-slide-in">
            {/* Category Filter */}
            <div className="space-y-1">
              <label>Category</label>
              <select 
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
                className="w-full p-1.5 border border-card-border rounded bg-background text-foreground text-xs"
              >
                {uniqueCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
            {/* City Filter */}
            <div className="space-y-1">
              <label>City</label>
              <select 
                value={filterCity}
                onChange={e => setFilterCity(e.target.value)}
                className="w-full p-1.5 border border-card-border rounded bg-background text-foreground text-xs"
              >
                {uniqueCities.map(city => <option key={city} value={city}>{city}</option>)}
              </select>
            </div>
            {/* Source Filter */}
            <div className="space-y-1">
              <label>Source</label>
              <select 
                value={filterSource}
                onChange={e => setFilterSource(e.target.value)}
                className="w-full p-1.5 border border-card-border rounded bg-background text-foreground text-xs"
              >
                <option value="All">All</option>
                <option value="GoogleMaps">Google Maps</option>
                <option value="JustDial">JustDial</option>
              </select>
            </div>
            {/* Rating Filter */}
            <div className="space-y-1">
              <label>Min Rating</label>
              <select 
                value={filterRating}
                onChange={e => setFilterRating(e.target.value)}
                className="w-full p-1.5 border border-card-border rounded bg-background text-foreground text-xs"
              >
                <option value="All">All Ratings</option>
                <option value="4.5">4.5+ Stars</option>
                <option value="4.0">4.0+ Stars</option>
                <option value="3.5">3.5+ Stars</option>
              </select>
            </div>
            {/* Website Filter */}
            <div className="space-y-1">
              <label>Website</label>
              <select 
                value={filterWebsite}
                onChange={e => setFilterWebsite(e.target.value)}
                className="w-full p-1.5 border border-card-border rounded bg-background text-foreground text-xs"
              >
                <option value="All">All</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            {/* Email Filter */}
            <div className="space-y-1">
              <label>Email</label>
              <select 
                value={filterEmail}
                onChange={e => setFilterEmail(e.target.value)}
                className="w-full p-1.5 border border-card-border rounded bg-background text-foreground text-xs"
              >
                <option value="All">All</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            {/* Phone Filter */}
            <div className="space-y-1">
              <label>Phone</label>
              <select 
                value={filterPhone}
                onChange={e => setFilterPhone(e.target.value)}
                className="w-full p-1.5 border border-card-border rounded bg-background text-foreground text-xs"
              >
                <option value="All">All</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
            {/* Imported Filter */}
            <div className="space-y-1">
              <label>CRM Import Status</label>
              <select 
                value={filterImported}
                onChange={e => setFilterImported(e.target.value)}
                className="w-full p-1.5 border border-card-border rounded bg-background text-foreground text-xs"
              >
                <option value="All">All</option>
                <option value="New">Not Imported</option>
                <option value="Imported">Already Imported</option>
              </select>
            </div>
          </div>
        )}

        {/* Results Table */}
        {loadingResults ? (
          <div className="space-y-3 py-10">
            <div className="h-10 bg-muted/50 rounded animate-pulse" />
            <div className="h-10 bg-muted/50 rounded animate-pulse" />
            <div className="h-10 bg-muted/50 rounded animate-pulse" />
          </div>
        ) : resultsList.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center space-y-2 border border-dashed border-card-border rounded-xl">
            <Search size={32} className="text-muted-foreground" />
            <h4 className="text-xs font-bold text-foreground">No Discovered Leads Loaded</h4>
            <p className="text-[11px] text-muted-foreground max-w-sm">
              Configure parameters and launch a search, or navigate to history logs to view previous outputs.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-card-border rounded-xl">
            <table className="w-full text-xs text-left border-collapse text-muted-foreground font-semibold">
              <thead className="bg-muted/50 border-b border-card-border text-[10px] text-muted-foreground uppercase font-bold sticky top-0 z-10">
                <tr>
                  <th className="px-4 py-3 text-center w-10">
                    <input 
                      type="checkbox" 
                      checked={selectedIds.length === paginatedLeads.length && paginatedLeads.length > 0} 
                      onChange={handleSelectAll} 
                      className="rounded border-card-border text-primary focus:ring-primary"
                    />
                  </th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => requestSort('name')}>
                    <span className="flex items-center gap-1">Business Name <ArrowUpDown size={10} /></span>
                  </th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 cursor-pointer select-none" onClick={() => requestSort('rating')}>
                    <span className="flex items-center gap-1">Rating <ArrowUpDown size={10} /></span>
                  </th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Website</th>
                  <th className="px-4 py-3">Duplicate Checks</th>
                  <th className="px-4 py-3 text-right">Lead Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border text-foreground">
                {paginatedLeads.map(lead => (
                  <tr 
                    key={lead._id}
                    onClick={() => setPreviewLead(lead)}
                    className="hover:bg-muted/30 transition-colors cursor-pointer group"
                  >
                    <td className="px-4 py-3.5 text-center" onClick={e => e.stopPropagation()}>
                      <input 
                        type="checkbox" 
                        checked={selectedIds.includes(lead._id)} 
                        onChange={() => handleSelectRow(lead._id)}
                        className="rounded border-card-border text-primary focus:ring-primary"
                      />
                    </td>
                    <td className="px-4 py-3.5 font-bold group-hover:text-primary transition-colors max-w-[200px] truncate">
                      {lead.businessName}
                    </td>
                    <td className="px-4 py-3.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                      {lead.category || 'N/A'}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-foreground">
                      {lead.rating ? (
                        <span className="flex items-center gap-1">
                          <Star size={11} className="fill-amber-500 text-amber-500" />
                          {lead.rating}
                        </span>
                      ) : 'N/A'}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-muted-foreground">{lead.phone || 'N/A'}</td>
                    <td className="px-4 py-3.5">
                      {lead.website ? (
                        <a 
                          href={lead.website} 
                          target="_blank" 
                          rel="noreferrer" 
                          onClick={e => e.stopPropagation()}
                          className="text-primary hover:underline"
                        >
                          Visit Site
                        </a>
                      ) : 'N/A'}
                    </td>
                    <td className="px-4 py-3.5">{getDuplicateBadge(lead)}</td>
                    <td className="px-4 py-3.5 text-right font-extrabold">{getQualityScore(lead)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Toolbar */}
        {totalPages > 1 && (
          <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground border-t border-card-border pt-4">
            <span>Showing {indexOfFirstLead + 1} to {Math.min(indexOfLastLead, sortedLeads.length)} of {sortedLeads.length} leads</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-1 border border-card-border rounded hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span>Page {currentPage} of {totalPages}</span>
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-1 border border-card-border rounded hover:bg-muted disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}

      </div>

      {/* 6. Lead Preview Drawer */}
      {previewLead && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex justify-end z-50 animate-fade-in" onClick={() => setPreviewLead(null)}>
          <div 
            className="w-full max-w-md bg-card border-l border-card-border h-full p-6 shadow-2xl flex flex-col justify-between animate-slide-in text-xs font-semibold"
            onClick={e => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div className="space-y-1 max-w-[320px]">
                  <span className="text-[9px] font-extrabold bg-primary/10 text-primary px-2 py-0.5 rounded uppercase">
                    {previewLead.source === 'GoogleMaps' ? 'Google Maps' : 'JustDial'} Result
                  </span>
                  <h3 className="text-lg font-bold font-brand tracking-tight text-foreground truncate">
                    {previewLead.businessName}
                  </h3>
                </div>
                <button 
                  onClick={() => setPreviewLead(null)}
                  className="p-1 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Duplicate Check Badge */}
              <div>{getDuplicateBadge(previewLead)}</div>

              {/* Business Data Grid */}
              <div className="space-y-3.5 border-t border-card-border pt-4 text-xs">
                
                <div className="flex gap-2.5 items-start">
                  <MapPin size={14} className="text-primary mt-0.5 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Address</p>
                    <p className="text-foreground leading-relaxed">{previewLead.address || 'No Address Logged'}</p>
                  </div>
                </div>

                {previewLead.city && (
                  <div className="flex gap-2.5 items-start">
                    <MapPin size={14} className="text-sky-500 mt-0.5 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-muted-foreground font-bold uppercase">Location Metadata</p>
                      <p className="text-foreground">{previewLead.city}, {previewLead.state || 'N/A'}</p>
                    </div>
                  </div>
                )}

                <div className="flex gap-2.5 items-start">
                  <Phone size={14} className="text-primary mt-0.5 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Phone Number</p>
                    <p className="text-foreground">{previewLead.phone || 'N/A'}</p>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <Mail size={14} className="text-primary mt-0.5 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Email Vector</p>
                    <p className="text-foreground">{previewLead.email || 'N/A'}</p>
                  </div>
                </div>

                <div className="flex gap-2.5 items-start">
                  <Globe size={14} className="text-primary mt-0.5 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">Website</p>
                    {previewLead.website ? (
                      <a href={previewLead.website} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                        {previewLead.website}
                      </a>
                    ) : 'N/A'}
                  </div>
                </div>

                {previewLead.rating && (
                  <div className="flex gap-2.5 items-start">
                    <Star size={14} className="text-amber-500 mt-0.5 shrink-0 fill-amber-500" />
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-muted-foreground font-bold uppercase">Scraper Rating Metrics</p>
                      <p className="text-foreground font-bold flex items-center gap-1">
                        {previewLead.rating} / 5.0 
                        {previewLead.reviewsCount && <span className="text-muted-foreground font-normal">({previewLead.reviewsCount} reviews)</span>}
                      </p>
                    </div>
                  </div>
                )}

                {previewLead.openingHours && (
                  <div className="flex gap-2.5 items-start">
                    <Clock size={14} className="text-primary mt-0.5 shrink-0" />
                    <div className="space-y-0.5">
                      <p className="text-[10px] text-muted-foreground font-bold uppercase">Opening Hours</p>
                      <p className="text-foreground max-h-24 overflow-y-auto pr-2 whitespace-pre-line leading-relaxed">
                        {previewLead.openingHours}
                      </p>
                    </div>
                  </div>
                )}

              </div>
            </div>

            {/* Import options directly inside preview drawer */}
            <div className="border-t border-card-border pt-4">
              {!previewLead.isImported ? (
                <button
                  onClick={() => {
                    setSelectedIds([previewLead._id]);
                    setPreviewLead(null);
                    handleBulkImport();
                  }}
                  className="w-full py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg cursor-pointer transition-colors text-center"
                >
                  Import Single Lead
                </button>
              ) : (
                <div className="p-3 bg-muted/30 border border-card-border text-center rounded-xl text-muted-foreground font-bold">
                  Lead already active inside CRM database.
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* 7. Import Dialog Modal */}
      {showImportDialog && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in">
          <div className="w-full max-w-md bg-card border border-card-border rounded-2xl p-6 shadow-2xl space-y-6 text-xs font-semibold animate-slide-in">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-bold text-foreground">Import Selected Discovery Leads</h3>
                <p className="text-muted-foreground">Select duplicate validation policies before pushing to active pipelines.</p>
              </div>
              <button 
                onClick={() => setShowImportDialog(false)}
                className="p-1 hover:bg-muted rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {!importSummary ? (
              /* Configuration options */
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-muted-foreground block">Duplicate Conflict Strategy</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setMergeStrategy('skip')}
                      className={`py-2 px-3 border rounded-lg font-bold text-center cursor-pointer transition-colors ${
                        mergeStrategy === 'skip'
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-card-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      Skip Duplicates
                    </button>
                    <button
                      onClick={() => setMergeStrategy('merge')}
                      className={`py-2 px-3 border rounded-lg font-bold text-center cursor-pointer transition-colors ${
                        mergeStrategy === 'merge'
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-card-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      Merge New Fields
                    </button>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-relaxed pt-1">
                    {mergeStrategy === 'skip' 
                      ? 'Skips any records whose Email, Phone, or Domain matches a lead currently in the CRM.'
                      : 'Imports and merges missing fields into existing leads with conflicting contact parameters.'
                    }
                  </p>
                </div>

                <button
                  onClick={executeImport}
                  disabled={importing}
                  className="w-full py-2.5 bg-primary hover:bg-primary-hover disabled:bg-primary/50 text-white font-bold rounded-lg cursor-pointer transition-colors text-center shadow-md flex justify-center items-center gap-1.5"
                >
                  {importing ? (
                    <>
                      <div className="w-4 h-4 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                      Processing Imports...
                    </>
                  ) : (
                    <>Import {selectedIds.length} Leads</>
                  )}
                </button>
              </div>
            ) : (
              /* Summary Report */
              <div className="space-y-5">
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-status-interested/10 border border-status-interested/25 p-3 rounded-lg">
                    <p className="text-[9px] font-bold text-status-interested uppercase">Imported</p>
                    <p className="text-lg font-extrabold text-status-interested">{importSummary.imported}</p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg border border-card-border">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Skipped</p>
                    <p className="text-lg font-extrabold text-foreground">{importSummary.skipped}</p>
                  </div>
                  <div className="bg-status-lost/10 border border-status-lost/25 p-3 rounded-lg">
                    <p className="text-[9px] font-bold text-status-lost uppercase">Duplicates</p>
                    <p className="text-lg font-extrabold text-status-lost">{importSummary.duplicates}</p>
                  </div>
                  <div className="bg-muted p-3 rounded-lg border border-card-border">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase">Failed</p>
                    <p className="text-lg font-extrabold text-foreground">{importSummary.failed}</p>
                  </div>
                </div>

                <button
                  onClick={() => setShowImportDialog(false)}
                  className="w-full py-2 bg-muted hover:bg-card border border-card-border text-foreground font-bold rounded-lg cursor-pointer transition-colors text-center"
                >
                  Close Console
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
};

// Fallback search compass icon
const CompassIcon = () => (
  <svg className="w-12 h-12 text-primary/60 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 20a8 8 0 100-16 8 8 0 000 16z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 12l2-4-4 2 2 2z" />
  </svg>
);

export default LeadDiscoverySearch;
