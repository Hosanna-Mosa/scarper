import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Outlet } from 'react-router-dom';
import { 
  LayoutDashboard, Users, Globe, Brain, Mail, BarChart3, Settings, 
  Bell, Menu, X, ChevronLeft, ChevronRight, Sun, Moon, User, LogOut, Search,
  Compass, Sparkles, Bookmark, Send, Layers, Zap, Inbox, Kanban, AlertTriangle, RefreshCw, CheckCircle2, PhoneCall
} from 'lucide-react';
import { useAuth } from '../app/providers/AuthProvider';
import { useTheme } from '../app/providers/ThemeProvider';
import { useUI } from '../app/providers/UIProvider';
import apiClient from '../api/apiClient';

// Navigation Items mapping
const NAV_ITEMS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/deals', label: 'Sales Pipeline', icon: Kanban },
  { path: '/inbox', label: 'Unified Inbox', icon: Inbox },
  { path: '/lead-discovery', label: 'Lead Discovery', icon: Compass },
  { path: '/leads', label: 'Leads List', icon: Users },
  { path: '/phone-leads', label: 'Phone & Web Leads', icon: PhoneCall },
  { path: '/email-discovery', label: 'Email Discovery', icon: Search },
  { path: '/website-audit', label: 'Website Audit', icon: Globe },
  { path: '/ai-score', label: 'AI Score', icon: Brain },
  { path: '/ai-email', label: 'AI Email', icon: Sparkles },
  { path: '/email-outreach', label: 'Email Outreach', icon: Send },
  { path: '/email/send', label: 'SMTP Sending', icon: Mail },
  { path: '/automation/builder', label: 'Workflow Builder', icon: Layers },
  { path: '/automation', label: 'Email Automation', icon: Layers },
  { path: '/automation/n8n', label: 'n8n Engine', icon: Zap },
  { path: '/campaigns', label: 'Email Campaigns', icon: Mail },
  { path: '/campaigns/automation', label: 'Campaign Automation', icon: Send },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/settings', label: 'Settings', icon: Settings },
];

const DashboardLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { 
    sidebarCollapsed, setSidebarCollapsed, 
    searchOpen, setSearchOpen, 
    notificationsOpen, setNotificationsOpen 
  } = useUI();
  
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [apiHealthAlert, setApiHealthAlert] = useState<{ 
    hasError: boolean; 
    type: 'error' | 'success'; 
    message: string; 
    service: string; 
  } | null>(null);

  const fetchScraperApiStatus = async () => {
    try {
      const res: any = await apiClient.get('/scraper/keys/status');
      if (res && res.data && res.data.hasError) {
        setApiHealthAlert({
          hasError: true,
          type: 'error',
          message: res.data.errorMessage || 'API key limit is exceeded',
          service: res.data.service || 'Scraper API'
        });
      }
    } catch (err) {
      // Ignore
    }
  };

  // Perform live Google Maps API probe check on page load/reload
  const checkScraperHealth = async () => {
    try {
      const res: any = await apiClient.get('/scraper/keys/check-health');
      if (res && res.data && res.data.hasError) {
        setApiHealthAlert({
          hasError: true,
          type: 'error',
          message: res.data.errorMessage || 'Google Maps Scraper API key limit is exceeded',
          service: res.data.service || 'Google Maps Scraper'
        });
      } else {
        setApiHealthAlert({
          hasError: false,
          type: 'success',
          message: 'Google Maps Scraper API key is active and healthy. Usage capacity is available.',
          service: 'Google Maps Scraper'
        });
      }
    } catch (err: any) {
      setApiHealthAlert({
        hasError: true,
        type: 'error',
        message: err.message || 'Google Maps API key limit is exceeded. Please update your API key in Settings.',
        service: 'Google Maps Scraper'
      });
    }
  };

  useEffect(() => {
    // Run live Google Maps API health probe on website reload
    checkScraperHealth();

    const interval = setInterval(fetchScraperApiStatus, 8000);

    const handleLimitExceededEvent = () => fetchScraperApiStatus();
    window.addEventListener('scraper_api_limit_exceeded', handleLimitExceededEvent);

    return () => {
      clearInterval(interval);
      window.removeEventListener('scraper_api_limit_exceeded', handleLimitExceededEvent);
    };
  }, []);

  const handleClearApiError = async () => {
    try {
      await apiClient.post('/scraper/keys/clear-error');
      setApiHealthAlert(null);
    } catch (err) {
      // Ignore
    }
  };

  // Mock Notification State
  const [notifications, setNotifications] = useState([
    { id: '1', title: 'New Leads Scraped', message: 'JustDial scraper job completed with 45 new leads.', read: false, time: '10m ago' },
    { id: '2', title: 'Callback Reminder', message: 'Follow up call scheduled for Triozen Gym.', read: false, time: '1h ago' },
    { id: '3', title: 'Campaign Reply', message: 'Received interested response from Restaurant Lead.', read: true, time: '2d ago' },
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const handleNavigate = (path: string) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  // Generate breadcrumb items from active pathname
  const getBreadcrumbs = () => {
    const paths = location.pathname.split('/').filter(Boolean);
    return paths.map((path, idx) => {
      const href = '/' + paths.slice(0, idx + 1).join('/');
      const label = path.charAt(0).toUpperCase() + path.slice(1).replace('-', ' ');
      return { href, label };
    });
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <div className="min-h-screen bg-background text-foreground flex font-sans">
      
      {/* ================================================== */}
      {/* 1. SIDEBAR (DESKTOP / LAPTOP)                      */}
      {/* ================================================== */}
      <aside 
        className={`hidden md:flex flex-col border-r border-card-border bg-card/60 backdrop-blur-lg sticky top-0 h-screen transition-all duration-300 z-20 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-card-border">
          {!sidebarCollapsed && (
            <span className="font-brand font-bold tracking-wider text-primary text-lg transition-opacity duration-300">
              LeadHarvest
            </span>
          )}
          {sidebarCollapsed && (
            <span className="font-brand font-black text-primary text-xl mx-auto">
              LH
            </span>
          )}
          <button 
            onClick={() => setSidebarCollapsed(prev => !prev)}
            className="p-1 hover:bg-muted rounded-lg border border-card-border text-muted-foreground hover:text-foreground transition-colors"
          >
            {sidebarCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 py-4 px-2 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleNavigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all group relative ${
                  isActive 
                    ? 'bg-primary text-white shadow-sm shadow-primary/20' 
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-white' : 'text-muted-foreground group-hover:text-foreground'} />
                
                {!sidebarCollapsed && (
                  <span className="truncate transition-opacity duration-300">{item.label}</span>
                )}

                {/* Collapsed Tooltip */}
                {sidebarCollapsed && (
                  <div className="absolute left-full ml-4 px-2 py-1 rounded bg-zinc-950 text-white text-xs font-semibold whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-md border border-zinc-800 z-50">
                    {item.label}
                  </div>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* ================================================== */}
      {/* 2. MOBILE NAVIGATION SLIDING DRAWER                */}
      {/* ================================================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Overlay */}
          <div 
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
          />
          {/* Sidebar Panel */}
          <div className="relative w-64 max-w-xs bg-card border-r border-card-border h-full flex flex-col p-4 animate-slide-in">
            <div className="flex justify-between items-center pb-4 border-b border-card-border">
              <span className="font-brand font-bold tracking-wider text-primary text-lg">LeadHarvest</span>
              <button 
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X size={20} />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1.5 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <button
                    key={item.path}
                    onClick={() => handleNavigate(item.path)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive 
                        ? 'bg-primary text-white shadow-sm' 
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                    }`}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* ================================================== */}
      {/* 3. MAIN CONTAINER (HEADER + PAGE SCREEN)           */}
      {/* ================================================== */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        {/* TOP NAVBAR */}
        <header className="h-16 border-b border-card-border bg-card/40 backdrop-blur-md flex items-center justify-between px-4 md:px-6 sticky top-0 z-10">
          
          {/* Left panel: Hamburger menu + Breadcrumbs */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
            >
              <Menu size={20} />
            </button>

            {/* Breadcrumb System */}
            <nav className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <span className="hover:text-foreground cursor-pointer" onClick={() => navigate('/dashboard')}>Root</span>
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={crumb.href}>
                  <span className="text-muted-foreground/40">/</span>
                  <span 
                    className={`cursor-pointer hover:text-foreground ${idx === breadcrumbs.length - 1 ? 'text-foreground font-bold' : ''}`}
                    onClick={() => navigate(crumb.href)}
                  >
                    {crumb.label}
                  </span>
                </React.Fragment>
              ))}
            </nav>
          </div>

          {/* Right panel: Global Search trigger, Notification bell, Theme Toggle, User Profile */}
          <div className="flex items-center gap-3">
            
            {/* Quick Search Trigger Button */}
            <button 
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-muted/50 hover:bg-muted border border-card-border rounded-lg text-xs text-muted-foreground transition-colors"
            >
              <Search size={14} />
              <span className="hidden md:inline">Search CRM...</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-card border border-card-border rounded text-muted-foreground">
                Cmd K
              </kbd>
            </button>

            {/* Theme Toggle Button */}
            <button 
              onClick={toggleTheme}
              className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              title="Toggle Color Theme"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Notifications Menu Trigger */}
            <div className="relative">
              <button 
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors relative"
                title="Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-status-lost ring-2 ring-card animate-pulse" />
                )}
              </button>

              {/* Notification Dropdown Drawer */}
              {notificationsOpen && (
                <>
                  <div onClick={() => setNotificationsOpen(false)} className="fixed inset-0 z-30" />
                  <div className="absolute right-0 mt-2 w-80 md:w-96 rounded-xl border border-card-border bg-card shadow-2xl p-4 space-y-3 z-40 animate-slide-in">
                    <div className="flex items-center justify-between border-b border-card-border pb-2.5">
                      <div className="flex items-center gap-2">
                        <Bell size={16} className="text-primary" />
                        <span className="font-bold text-sm text-foreground">Notifications</span>
                        {unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold bg-primary/10 text-primary rounded-full">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button 
                          onClick={markAllRead} 
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {notifications.map(n => (
                        <div 
                          key={n.id}
                          className={`p-2.5 rounded-lg border text-xs space-y-1 transition-all ${
                            !n.read 
                              ? 'border-primary/30 bg-primary/5 text-foreground font-medium' 
                              : 'border-card-border bg-card/40 text-muted-foreground'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold">{n.title}</span>
                            <span className="text-[10px] opacity-70">{n.time}</span>
                          </div>
                          <p className="leading-snug text-[11px]">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setProfileDropdownOpen(prev => !prev)}
                className="w-8 h-8 rounded-full border border-card-border bg-primary/10 text-primary hover:bg-primary/20 transition-all font-bold text-xs uppercase flex items-center justify-center"
              >
                {user?.email?.charAt(0) || 'A'}
              </button>

              {profileDropdownOpen && (
                <>
                  <div onClick={() => setProfileDropdownOpen(false)} className="fixed inset-0 z-30" />
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-card-border bg-card shadow-lg p-2.5 space-y-2 z-40 animate-slide-in">
                    <div className="px-2 py-1.5 border-b border-card-border">
                      <p className="text-sm font-bold text-foreground">CRM Administrator</p>
                      <p className="text-xs text-muted-foreground truncate">{user?.email || 'admin@triozen.tech'}</p>
                    </div>
                    <button 
                      onClick={() => { setProfileDropdownOpen(false); navigate('/settings'); }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
                    >
                      <User size={14} />
                      View CRM Profile
                    </button>
                    <button 
                      onClick={() => { setProfileDropdownOpen(false); logout(); navigate('/login'); }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-status-lost hover:bg-status-lost/10 transition-all"
                    >
                      <LogOut size={14} />
                      Logout Session
                    </button>
                  </div>
                </>
              )}
            </div>

          </div>
        </header>

        {/* POP-UP SCRAPER API HEALTH & ALERT BANNER (SUCCESS OR WARNING) */}
        {apiHealthAlert && (
          <div className={`border-b px-4 md:px-6 py-2.5 flex items-center justify-between z-20 w-full text-xs font-medium backdrop-blur-md transition-all ${
            apiHealthAlert.type === 'error' 
              ? 'bg-red-500/15 border-red-500/30 text-red-600 dark:text-red-400' 
              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
          }`}>
            <div className="flex items-center space-x-2.5 overflow-hidden">
              {apiHealthAlert.type === 'error' ? (
                <AlertTriangle className="h-4 w-4 text-red-500 shrink-0 animate-bounce" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 animate-pulse" />
              )}
              <span className="truncate">
                <strong className="font-bold">
                  {apiHealthAlert.type === 'error' ? 'Scraper API Warning:' : 'Scraper API Status:'}
                </strong>{' '}
                {apiHealthAlert.message}
              </span>
            </div>
            <div className="flex items-center space-x-2 shrink-0 ml-4">
              <button 
                onClick={checkScraperHealth}
                className={`px-2.5 py-1 rounded font-semibold transition-all border flex items-center gap-1 text-[11px] ${
                  apiHealthAlert.type === 'error'
                    ? 'bg-red-500/20 hover:bg-red-500/30 text-red-600 dark:text-red-300 border-red-500/30'
                    : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                }`}
                title="Re-check Google Maps API health"
              >
                <RefreshCw size={11} /> Re-check
              </button>
              {apiHealthAlert.type === 'error' && (
                <button 
                  onClick={() => navigate('/settings')}
                  className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded font-bold transition-all shadow text-[11px]"
                >
                  Update Key
                </button>
              )}
              <button 
                onClick={() => setApiHealthAlert(null)}
                className={`p-1 rounded transition-all ${
                  apiHealthAlert.type === 'error' ? 'hover:bg-red-500/20 text-red-500' : 'hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                }`}
                title="Dismiss Alert"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        {/* PAGE BODY VIEWPORT */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 bg-background">
          {children || <Outlet />}
        </main>
      </div>

      {/* ================================================== */}
      {/* 4. GLOBAL SEARCH MODAL / DRAWER SYSTEM             */}
      {/* ================================================== */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4">
          <div onClick={() => setSearchOpen(false)} className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          
          <div className="relative w-full max-w-lg bg-card border border-card-border rounded-xl shadow-2xl p-4 space-y-4 animate-slide-in">
            <div className="flex items-center gap-2.5 px-1 border-b border-card-border pb-3">
              <Search size={18} className="text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Type business name, phone, or category to find..."
                className="flex-1 bg-transparent text-sm text-foreground placeholder-muted-foreground focus:outline-none"
                autoFocus
              />
              <button 
                onClick={() => setSearchOpen(false)}
                className="text-xs text-muted-foreground border border-card-border hover:bg-muted px-1.5 py-0.5 rounded"
              >
                ESC
              </button>
            </div>
            
            <div className="space-y-2 text-left">
              <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Recent Scrape Queries</h4>
              <div className="space-y-1">
                <button className="w-full text-xs font-semibold p-2 hover:bg-muted rounded-lg text-muted-foreground text-left flex justify-between">
                  <span>Category: Gym in Bangalore</span>
                  <span className="text-[10px] text-muted-foreground/60">Search query</span>
                </button>
                <button className="w-full text-xs font-semibold p-2 hover:bg-muted rounded-lg text-muted-foreground text-left flex justify-between">
                  <span>Triozen Web Solutions</span>
                  <span className="text-[10px] text-muted-foreground/60">Lead profile</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================== */}
      {/* 5. NOTIFICATION DRAWER / PANEL                     */}
      {/* ================================================== */}
      {notificationsOpen && (
        <div className="fixed inset-y-0 right-0 z-50 flex pl-10 max-w-full">
          <div onClick={() => setNotificationsOpen(false)} className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
          
          <div className="relative w-screen max-w-md bg-card border-l border-card-border flex flex-col animate-slide-in shadow-2xl">
            <div className="h-16 flex justify-between items-center px-6 border-b border-card-border">
              <div className="flex items-center gap-2">
                <Bell size={18} className="text-primary" />
                <h3 className="text-sm font-bold font-brand tracking-wider">System Alerts</h3>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 bg-status-lost/10 text-status-lost text-[10px] font-black rounded-full">
                    {unreadCount} New
                  </span>
                )}
              </div>
              <button 
                onClick={() => setNotificationsOpen(false)}
                className="p-1 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Feed logs</span>
                {unreadCount > 0 && (
                  <button 
                    onClick={markAllRead}
                    className="text-[10px] font-bold text-primary hover:text-primary-hover transition-colors"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center space-y-2">
                  <Bell size={32} className="text-muted-foreground/30" />
                  <p className="text-xs text-muted-foreground">All caught up! No notifications.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map(n => (
                    <div 
                      key={n.id} 
                      className={`p-3.5 rounded-xl border transition-all text-left space-y-1.5 ${
                        n.read ? 'bg-card border-card-border opacity-70' : 'bg-primary/5 border-primary/20 shadow-sm'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <h4 className="text-xs font-bold text-foreground">{n.title}</h4>
                        <span className="text-[9px] text-muted-foreground">{n.time}</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{n.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default DashboardLayout;
