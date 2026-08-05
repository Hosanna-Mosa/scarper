import { lazy, Suspense } from 'react';
import { RouteObject, Navigate } from 'react-router-dom';
import ProtectedRoute from '../components/ProtectedRoute';
import NotFound from '../pages/NotFound';
import DashboardLayout from '../layouts/DashboardLayout';

// Lazy load route pages to enable chunk-based code-splitting
const Login = lazy(() => import('../features/auth/pages/Login'));
const Dashboard = lazy(() => import('../features/dashboard/pages/Dashboard'));
const LeadList = lazy(() => import('../features/lead-crm/pages/LeadList'));
const PhoneLeadsPage = lazy(() => import('../features/lead-crm/pages/PhoneLeadsPage'));
const PipelineLeadsPage = lazy(() => import('../features/lead-crm/pages/PipelineLeadsPage'));
const LeadDetails = lazy(() => import('../features/lead-crm/pages/LeadDetails'));
const WebsiteAudit = lazy(() => import('../features/website-audit/pages/WebsiteAudit'));
const AiIntelligence = lazy(() => import('../features/ai-intelligence/pages/AiIntelligence'));
const CampaignList = lazy(() => import('../features/campaigns/pages/CampaignList'));
const CampaignNew = lazy(() => import('../features/campaigns/pages/CampaignNew'));
const CampaignDetails = lazy(() => import('../features/campaigns/pages/CampaignDetails'));
const Analytics = lazy(() => import('../features/analytics/pages/AnalyticsDashboardPage'));
const Settings = lazy(() => import('../features/settings/pages/Settings'));
const LeadDiscoveryDashboard = lazy(() => import('../features/lead-discovery/pages/LeadDiscoveryDashboard'));
const LeadDiscoverySearch = lazy(() => import('../features/lead-discovery/pages/LeadDiscoverySearch'));
const LeadDiscoveryHistory = lazy(() => import('../features/lead-discovery/pages/LeadDiscoveryHistory'));
const LeadDiscoveryJobDetails = lazy(() => import('../features/lead-discovery/pages/LeadDiscoveryJobDetails'));

// Dedicated AI Email Module Pages
const AiEmailDashboard = lazy(() => import('../features/ai-email/pages/AiEmailDashboard'));
const GenerateEmailWorkstation = lazy(() => import('../features/ai-email/pages/GenerateEmailWorkstation'));
const EmailEditorPage = lazy(() => import('../features/ai-email/pages/EmailEditorPage'));
const TemplatesPage = lazy(() => import('../features/ai-email/pages/TemplatesPage'));

// Email Outreach Workspace Pages (Sprint 15)
const OutreachDashboard = lazy(() => import('../features/email-outreach/pages/OutreachDashboard'));
const DraftManagerPage = lazy(() => import('../features/email-outreach/pages/DraftManagerPage'));
const OutreachTemplatesPage = lazy(() => import('../features/email-outreach/pages/OutreachTemplatesPage'));
const OutreachHistoryPage = lazy(() => import('../features/email-outreach/pages/OutreachHistoryPage'));

// SMTP Email Sending System Pages (Sprint 16)
const SendEmailWorkstation = lazy(() => import('../features/smtp-sending/pages/SendEmailWorkstation'));
const SentEmailsPage = lazy(() => import('../features/smtp-sending/pages/SentEmailsPage'));
const FailedEmailsPage = lazy(() => import('../features/smtp-sending/pages/FailedEmailsPage'));
const EmailLogsPage = lazy(() => import('../features/smtp-sending/pages/EmailLogsPage'));

// Email Automation & Sequences Pages (Sprint 17 & 21B)
const AutomationDashboard = lazy(() => import('../features/automation/pages/AutomationDashboard'));
const SequenceBuilderPage = lazy(() => import('../features/automation/pages/SequenceBuilderPage'));
const AutomationDetailsPage = lazy(() => import('../features/automation/pages/AutomationDetailsPage'));
const AutomationHistoryPage = lazy(() => import('../features/automation/pages/AutomationHistoryPage'));
const VisualWorkflowBuilderPage = lazy(() => import('../features/automation/pages/VisualWorkflowBuilderPage'));

// n8n Integration & Workflow Engine Pages (Sprint 18)
const N8nDashboard = lazy(() => import('../features/automation/pages/N8nDashboard'));
const N8nWorkflowsPage = lazy(() => import('../features/automation/pages/N8nWorkflowsPage'));
const N8nExecutionLogsPage = lazy(() => import('../features/automation/pages/N8nExecutionLogsPage'));
const N8nSettingsPage = lazy(() => import('../features/automation/pages/N8nSettingsPage'));

// Email Discovery Engine Pages
const EmailDiscoveryDashboard = lazy(() => import('../features/email-discovery/pages/EmailDiscoveryDashboard'));
const DiscoveryHistoryPage = lazy(() => import('../features/email-discovery/pages/DiscoveryHistoryPage'));
const LeadDiscoveryDetailsPage = lazy(() => import('../features/email-discovery/pages/LeadDiscoveryDetailsPage'));

// Campaign Automation Engine Pages (Sprint 22)
const CampaignAutomationDashboardPage = lazy(() => import('../features/campaigns/pages/CampaignAutomationDashboardPage'));

// Unified Inbox & AI Reply Intelligence (Sprint 23)
const UnifiedInboxPage = lazy(() => import('../features/inbox/pages/UnifiedInboxPage'));

// Sales Pipeline & Deal Management (Sprint 24)
const SalesPipelinePage = lazy(() => import('../features/deals/pages/SalesPipelinePage'));

// Loading indicator component for chunk resolutions
const PageLoader = () => (
  <div className="h-[50vh] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
  </div>
);

import { useRouteError } from 'react-router-dom';
import { ShieldAlert, RefreshCw } from 'lucide-react';

const withSuspense = (Component: React.ComponentType) => (
  <Suspense fallback={<PageLoader />}>
    <Component />
  </Suspense>
);

// Route-level error boundary catcher component
const RouteErrorBoundary = () => {
  const error: any = useRouteError();
  console.error('[Route Error Caught]', error);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-foreground p-6">
      <div className="max-w-md w-full border border-status-lost/20 bg-status-lost/5 rounded-2xl p-8 text-center space-y-5 shadow-xl">
        <ShieldAlert size={48} className="text-status-lost mx-auto animate-bounce" />
        <div className="space-y-2 text-left">
          <h2 className="text-xl font-bold font-brand tracking-tight text-center">System Render Failure</h2>
          <p className="text-xs text-muted-foreground leading-relaxed text-center">
            A component-level runtime crash occurred while loading this page. The layout state has been safely captured.
          </p>
          <pre className="p-3 bg-card border border-card-border rounded-lg text-[10px] text-status-lost/80 font-mono overflow-x-auto max-h-32 leading-relaxed">
            {error?.message || error?.toString() || 'Unknown rendering error'}
          </pre>
        </div>
        <button
          onClick={() => { window.location.href = '/dashboard'; }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-lg shadow transition-colors cursor-pointer"
        >
          <RefreshCw size={12} /> Return to Dashboard
        </button>
      </div>
    </div>
  );
};

export const appRoutes: RouteObject[] = [
  {
    path: '/login',
    element: withSuspense(Login),
    errorElement: <RouteErrorBoundary />
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <DashboardLayout />
      </ProtectedRoute>
    ),
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: 'dashboard', element: withSuspense(Dashboard) },
      { path: 'leads', element: withSuspense(LeadList) },
      { path: 'phone-leads', element: withSuspense(PhoneLeadsPage) },
      { path: 'pipeline-leads', element: withSuspense(PipelineLeadsPage) },
      { path: 'leads/:id', element: withSuspense(LeadDetails) },
      { path: 'leads/:id/ai-score', element: withSuspense(AiIntelligence) },
      { path: 'website-audit', element: withSuspense(WebsiteAudit) },
      { path: 'ai-score', element: withSuspense(AiIntelligence) },
      { path: 'ai-email', element: withSuspense(AiEmailDashboard) },
      { path: 'ai-email/new', element: withSuspense(GenerateEmailWorkstation) },
      { path: 'ai-email/:id', element: withSuspense(EmailEditorPage) },
      { path: 'email-outreach', element: withSuspense(OutreachDashboard) },
      { path: 'email-outreach/drafts', element: withSuspense(DraftManagerPage) },
      { path: 'email-outreach/templates', element: withSuspense(OutreachTemplatesPage) },
      { path: 'email-outreach/history', element: withSuspense(OutreachHistoryPage) },
      { path: 'email/send', element: withSuspense(SendEmailWorkstation) },
      { path: 'email/sent', element: withSuspense(SentEmailsPage) },
      { path: 'email/failed', element: withSuspense(FailedEmailsPage) },
      { path: 'email/logs', element: withSuspense(EmailLogsPage) },
      { path: 'automation', element: withSuspense(AutomationDashboard) },
      { path: 'automation/builder', element: withSuspense(VisualWorkflowBuilderPage) },
      { path: 'automation/workflows', element: withSuspense(VisualWorkflowBuilderPage) },
      { path: 'automation/new', element: withSuspense(SequenceBuilderPage) },
      { path: 'automation/:id', element: withSuspense(AutomationDetailsPage) },
      { path: 'automation/:id/edit', element: withSuspense(SequenceBuilderPage) },
      { path: 'automation/history', element: withSuspense(AutomationHistoryPage) },
      { path: 'automation/n8n', element: withSuspense(N8nDashboard) },
      { path: 'automation/n8n/workflows', element: withSuspense(N8nWorkflowsPage) },
      { path: 'automation/n8n/logs', element: withSuspense(N8nExecutionLogsPage) },
      { path: 'automation/n8n/settings', element: withSuspense(N8nSettingsPage) },
      { path: 'email-discovery', element: withSuspense(EmailDiscoveryDashboard) },
      { path: 'email-discovery/history', element: withSuspense(DiscoveryHistoryPage) },
      { path: 'email-discovery/:leadId', element: withSuspense(LeadDiscoveryDetailsPage) },
      { path: 'templates', element: withSuspense(TemplatesPage) },
      { path: 'campaigns', element: withSuspense(CampaignList) },
      { path: 'campaigns/automation', element: withSuspense(CampaignAutomationDashboardPage) },
      { path: 'inbox', element: withSuspense(UnifiedInboxPage) },
      { path: 'deals', element: withSuspense(SalesPipelinePage) },
      { path: 'campaigns/new', element: withSuspense(CampaignNew) },
      { path: 'campaigns/:id', element: withSuspense(CampaignDetails) },
      { path: 'analytics', element: withSuspense(Analytics) },
      { path: 'settings', element: withSuspense(Settings) },
      { path: 'lead-discovery', element: withSuspense(LeadDiscoveryDashboard) },
      { path: 'lead-discovery/search', element: withSuspense(LeadDiscoverySearch) },
      { path: 'lead-discovery/history', element: withSuspense(LeadDiscoveryHistory) },
      { path: 'lead-discovery/jobs/:id', element: withSuspense(LeadDiscoveryJobDetails) },
      { path: '*', element: withSuspense(NotFound) }
    ]
  },
  {
    path: '*',
    element: <NotFound />
  }
];
