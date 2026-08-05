import React from 'react';
import { Search, Filter, X } from 'lucide-react';

interface Props {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  sourceFilter: string;
  onSourceFilterChange: (value: string) => void;
  onResetFilters: () => void;
}

export const DiscoveryFiltersBar: React.FC<Props> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  sourceFilter,
  onSourceFilterChange,
  onResetFilters
}) => {
  const hasActiveFilters = searchQuery !== '' || statusFilter !== 'ALL' || sourceFilter !== 'ALL';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-card-border p-3.5 rounded-xl shadow-sm">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[240px]">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by business name, website, email, city, category..."
          className="w-full pl-9 pr-4 py-2 bg-muted/50 border border-card-border rounded-lg text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
        />
        {searchQuery && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Filter Selects */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Filter size={13} />
          <span className="font-medium">Filter by:</span>
        </div>

        {/* Discovery Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
          className="px-3 py-1.5 bg-muted/50 border border-card-border rounded-lg text-xs font-medium text-foreground focus:outline-none focus:border-primary/50 transition-colors cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending Engine</option>
          <option value="DISCOVERING">Discovering</option>
          <option value="FOUND">Found</option>
          <option value="NOT_FOUND">Not Found</option>
          <option value="FAILED">Failed</option>
        </select>

        {/* Email Source Filter */}
        <select
          value={sourceFilter}
          onChange={(e) => onSourceFilterChange(e.target.value)}
          className="px-3 py-1.5 bg-muted/50 border border-card-border rounded-lg text-xs font-medium text-foreground focus:outline-none focus:border-primary/50 transition-colors cursor-pointer"
        >
          <option value="ALL">All Email Sources</option>
          <option value="GOOGLE_MAPS">Google Maps</option>
          <option value="WEBSITE">Website Crawler</option>
          <option value="MANUAL">Manual Entry</option>
        </select>

        {hasActiveFilters && (
          <button
            onClick={onResetFilters}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-500 hover:text-rose-600 bg-rose-500/10 rounded-lg transition-colors cursor-pointer"
          >
            <X size={12} /> Reset
          </button>
        )}
      </div>
    </div>
  );
};
