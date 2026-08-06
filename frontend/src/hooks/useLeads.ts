import { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/apiClient';

export interface Lead {
  _id: string;
  businessName: string;
  category?: string;
  phone?: string;
  email?: string;
  website?: string;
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
}

export interface PaginationInfo {
  page: number;
  limit: number;
  totalPages: number;
  totalItems: number;
}

export interface LeadFilters {
  status?: string;
  source?: string;
  category?: string;
  city?: string;
  hasWebsite?: string;
  hasEmail?: string;
  hasPhone?: string;
  rating?: string;
  startDate?: string;
  endDate?: string;
}

export const useLeads = (initialPage = 1, initialLimit = 10) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [page, setPage] = useState<number>(initialPage);
  const [limit, setLimit] = useState<number>(initialLimit);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: initialPage,
    limit: initialLimit,
    totalPages: 1,
    totalItems: 0
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Search, Sorting, and Filter states
  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [filters, setFilters] = useState<LeadFilters>({});

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit,
        search: search.trim() || undefined,
        sortBy,
        ...filters
      };

      const response: any = await apiClient.get('/leads', { params });
      
      if (response.success) {
        setLeads(response.data || []);
        setPagination(response.pagination || {
          page,
          limit,
          totalPages: Math.ceil((response.data || []).length / limit) || 1,
          totalItems: (response.data || []).length
        });
      } else {
        setError('Server returned an unsuccessful response.');
      }
    } catch (err: any) {
      console.error('[useLeads Fetch Error]', err);
      setError(err.message || 'An error occurred while loading leads.');
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, sortBy, JSON.stringify(filters)]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleSetLimit = (newLimit: number) => {
    setLimit(newLimit);
    setPage(1);
  };

  const resetFilters = () => {
    setFilters({});
    setSearch('');
    setPage(1);
  };

  return {
    leads,
    pagination,
    loading,
    error,
    search,
    setSearch,
    sortBy,
    setSortBy,
    filters,
    setFilters,
    setPage,
    setLimit: handleSetLimit,
    resetFilters,
    refresh: fetchLeads
  };
};

export default useLeads;
