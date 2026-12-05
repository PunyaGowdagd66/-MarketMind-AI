import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  Bookmark,
  Database,
  FileBarChart,
  FolderSearch,
  Home,
  LineChart,
  LogOut,
  Menu,
  MessageSquareHeart,
  Moon,
  PlusCircle,
  Search,
  Settings,
  Sparkles,
  Sun,
  Swords,
  X,
} from 'lucide-react';
import type { NavSectionId } from '../pages/OverviewPage';
import { DemoBanner } from '../components/DemoBanner';

interface DashboardLayoutProps {
  activeSection: NavSectionId;
  onNavigate: (section: NavSectionId) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  unreadAlertsCount: number;
  onOpenAlerts: () => void;
  darkMode: boolean;
  onToggleTheme: () => void;
  userName: string;
  isDemoMode: boolean;
  onSignOutOrExitDemo: () => void;
  onSwitchToSignIn: () => void;
  children: React.ReactNode;
}

const SIDEBAR_ITEMS: Array<{ id: NavSectionId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'new_research', label: 'New Research', icon: PlusCircle },
  { id: 'market_research', label: 'Market Research', icon: FolderSearch },
  { id: 'competitor_analysis', label: 'Competitor Analysis', icon: Swords },
  { id: 'customer_sentiment', label: 'Customer Sentiment', icon: MessageSquareHeart },
  { id: 'market_trends', label: 'Market Trends', icon: LineChart },
  { id: 'ai_insights', label: 'AI Insights', icon: Sparkles },
  { id: 'research_reports', label: 'Research Reports', icon: FileBarChart },
  { id: 'saved_research', label: 'Saved Research', icon: Bookmark },
  { id: 'data_sources', label: 'Data Sources', icon: Database },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardLayout({
  activeSection,
  onNavigate,
  searchQuery,
  onSearchChange,
  unreadAlertsCount,
  onOpenAlerts,
  darkMode,
  onToggleTheme,
  userName,
  isDemoMode,
  onSignOutOrExitDemo,
  onSwitchToSignIn,
  children,
}: DashboardLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectNav = (id: NavSectionId) => {
    onNavigate(id);
    setMobileMenuOpen(false);
  };

  const navContent = (
    <nav aria-label="Primary Workspace Navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {SIDEBAR_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelectNav(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              active
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight whitespace-nowrap">MarketMind AI</span>
        </div>

        {navContent}

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-medium text-slate-700 dark:text-slate-300 truncate">{userName}</p>
          <p className="truncate text-slate-500 dark:text-slate-400">
            {isDemoMode ? 'Demo Workspace' : 'Private Account (Email Hidden)'}
          </p>
          <button
            type="button"
            onClick={onSignOutOrExitDemo}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400"
          >
            <LogOut className="w-3.5 h-3.5" />
            {isDemoMode ? 'Exit Demo Mode' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 z-10">
            <div className="flex items-center justify-between px-4 h-14 border-b border-slate-200 dark:border-slate-800">
              <span className="text-base font-bold">MarketMind AI</span>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="lg:hidden flex items-center gap-2 shrink-0">
              <span className="text-base font-bold whitespace-nowrap">MarketMind AI</span>
            </div>

            <div className="relative max-w-sm w-full hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="search"
                aria-label="Search saved research projects"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (e.target.value.trim() && activeSection !== 'saved_research') {
                    onNavigate('saved_research');
                  }
                }}
                placeholder="Search projects..."
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAlerts}
              aria-label={`Notifications (${unreadAlertsCount} unread)`}
              className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadAlertsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-600 text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                  {unreadAlertsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <span className="truncate max-w-[120px]">{userName}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {isDemoMode && <DemoBanner onSignInClick={onSwitchToSignIn} />}
          {children}
        </main>
      </div>
    </div>
  );
}
