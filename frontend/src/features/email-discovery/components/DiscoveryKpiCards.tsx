import React from 'react';
import { 
  Users, Mail, Globe, CheckCircle2, XCircle, Clock, Search, Percent 
} from 'lucide-react';
import { EmailDiscoveryMetrics } from '../../../hooks/useEmailDiscovery';

interface Props {
  metrics: EmailDiscoveryMetrics | null;
  loading: boolean;
}

export const DiscoveryKpiCards: React.FC<Props> = ({ metrics, loading }) => {
  if (loading && !metrics) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 animate-pulse">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-28 bg-card border border-card-border rounded-xl p-4 space-y-3">
            <div className="h-4 w-20 bg-muted rounded" />
            <div className="h-8 w-16 bg-muted rounded" />
          </div>
        ))}
      </div>
    );
  }

  const m = metrics || {
    totalLeads: 0,
    withEmailTotal: 0,
    emailCoveragePercentage: 0,
    breakdown: { googleMaps: 0, websiteDiscovered: 0, manual: 0 },
    discoveryEngineStatus: { pending: 0, found: 0, notFound: 0, failed: 0 }
  };

  const cards = [
    {
      title: 'Total Leads',
      value: m.totalLeads.toLocaleString(),
      subtitle: `${m.withEmailTotal} with email`,
      icon: Users,
      color: 'text-primary',
      bg: 'bg-primary/10 border-primary/20'
    },
    {
      title: 'Email Coverage',
      value: `${m.emailCoveragePercentage}%`,
      subtitle: 'Total CRM leads with valid email',
      icon: Percent,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10 border-emerald-500/20'
    },
    {
      title: 'Discovered via Website',
      value: m.breakdown.websiteDiscovered.toLocaleString(),
      subtitle: 'Engine crawled & extracted',
      icon: Globe,
      color: 'text-sky-500',
      bg: 'bg-sky-500/10 border-sky-500/20'
    },
    {
      title: 'Google Maps Emails',
      value: m.breakdown.googleMaps.toLocaleString(),
      subtitle: 'Preserved original scraper emails',
      icon: Mail,
      color: 'text-purple-500',
      bg: 'bg-purple-500/10 border-purple-500/20'
    },
    {
      title: 'Pending Engine',
      value: m.discoveryEngineStatus.pending.toLocaleString(),
      subtitle: 'Eligible leads awaiting discovery',
      icon: Clock,
      color: 'text-amber-500',
      bg: 'bg-amber-500/10 border-amber-500/20'
    },
    {
      title: 'Emails Found',
      value: m.discoveryEngineStatus.found.toLocaleString(),
      subtitle: 'Engine discovery success',
      icon: CheckCircle2,
      color: 'text-teal-500',
      bg: 'bg-teal-500/10 border-teal-500/20'
    },
    {
      title: 'Not Found',
      value: m.discoveryEngineStatus.notFound.toLocaleString(),
      subtitle: 'No email on business site',
      icon: Search,
      color: 'text-muted-foreground',
      bg: 'bg-muted border-card-border'
    },
    {
      title: 'Discovery Failed',
      value: m.discoveryEngineStatus.failed.toLocaleString(),
      subtitle: 'Crawl or timeout errors',
      icon: XCircle,
      color: 'text-rose-500',
      bg: 'bg-rose-500/10 border-rose-500/20'
    }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={idx}
            className="p-4 bg-card border border-card-border rounded-xl shadow-sm hover:border-primary/40 transition-all duration-200 space-y-2 relative overflow-hidden group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                {card.title}
              </span>
              <div className={`p-2 rounded-lg border ${card.bg}`}>
                <Icon size={16} className={card.color} />
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-2xl font-bold font-brand tracking-tight text-foreground">
                {card.value}
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {card.subtitle}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
