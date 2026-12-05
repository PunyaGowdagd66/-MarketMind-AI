import React, { useCallback, useEffect, useState } from 'react';
import { AlertsDrawer } from './components/AlertsDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import {
  AIInsightsView,
  CompetitorAnalysisView,
  CustomerSentimentView,
  MarketResearchView,
  MarketTrendsView,
} from './pages/AnalysisViews';
import { AuthPage } from './pages/AuthPage';
import { NewResearchPage } from './pages/NewResearchPage';
import { OverviewPage, type NavSectionId } from './pages/OverviewPage';
import {
  DataSourcesView,
  ResearchReportsView,
  SavedResearchView,
  SettingsView,
} from './pages/WorkspaceViews';
import { fetchDemoBundle, fetchSystemStatus, retryResearchApi } from './services/apiClient';
import {
  deleteProjectFromFirestore,
  listAllUserAlertsFromFirestore,
  listUserProjectsFromFirestore,
  loadResearchBundleFromFirestore,
  markAlertReadInFirestore,
  saveResearchBundleToFirestore,
  saveSourcesToFirestore,
} from './services/firestoreService';
import type { MarketAlert, ResearchBundle, ResearchProject, SystemStatusResponse } from './types/marketmind';

function MarketMindWorkspace() {
  const { user, loading: authLoading, demoMode, exitDemoMode, logout } = useAuth();

  const [darkMode, setDarkMode] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [alertsOpen, setAlertsOpen] = useState(false);

  const [systemStatus, setSystemStatus] = useState<SystemStatusResponse | null>(null);
  const [projects, setProjects] = useState<ResearchProject[]>([]);
  const [activeBundle, setActiveBundle] = useState<ResearchBundle | null>(null);
  const [alerts, setAlerts] = useState<MarketAlert[]>([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  useEffect(() => {
    fetchSystemStatus()
      .then(setSystemStatus)
      .catch((err) => console.warn('System status unavailable:', err));
  }, []);

  const loadDemoData = useCallback(async () => {
    setWorkspaceLoading(true);
    try {
      const demo = await fetchDemoBundle();
      setProjects([demo.project]);
      setActiveBundle(demo);
      setAlerts(demo.alerts);
    } catch (err) {
      console.error('Failed to load demo bundle:', err);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  const loadUserWorkspace = useCallback(async (uid: string) => {
    setWorkspaceLoading(true);
    try {
      const [userProjects, userAlerts, demo] = await Promise.all([
        listUserProjectsFromFirestore(uid),
        listAllUserAlertsFromFirestore(uid),
        fetchDemoBundle(),
      ]);

      if (userProjects.length > 0) {
        setProjects(userProjects);
        const firstBundle = await loadResearchBundleFromFirestore(userProjects[0].projectId, uid);
        setActiveBundle(firstBundle || demo);
        setAlerts(userAlerts);
      } else {
        // Show clearly-labeled illustrative demo project until user creates their first live project
        setProjects([demo.project]);
        setActiveBundle(demo);
        setAlerts(demo.alerts);
      }
    } catch (err) {
      console.warn('Firestore workspace load fallback to demo:', err);
      await loadDemoData();
    } finally {
      setWorkspaceLoading(false);
    }
  }, [loadDemoData]);

  useEffect(() => {
    if (authLoading) return;
    if (user) {
      void loadUserWorkspace(user.uid);
    } else if (demoMode) {
      void loadDemoData();
    }
  }, [authLoading, user, demoMode, loadUserWorkspace, loadDemoData]);

  const handleSelectProject = async (projectId: string) => {
    if (projectId === 'demo_escooter_india_2026') {
      const demo = await fetchDemoBundle();
      setActiveBundle(demo);
      return;
    }
    if (!user) return;
    const loaded = await loadResearchBundleFromFirestore(projectId, user.uid);
    if (loaded) setActiveBundle(loaded);
  };

  const handleResearchCompleted = (bundle: ResearchBundle) => {
    setActiveBundle(bundle);
    setProjects((prev) => {
      const others = prev.filter((p) => p.projectId !== bundle.project.projectId && p.dataMode !== 'demo_sample');
      return [bundle.project, ...others];
    });
    setAlerts((prev) => [...bundle.alerts, ...prev.filter((a) => a.projectId !== bundle.project.projectId)]);
    setActiveSection('market_research');
  };

  const handleDeleteProject = async (projectId: string) => {
    if (!user) return;
    await deleteProjectFromFirestore(projectId, user.uid);
    const remaining = projects.filter((p) => p.projectId !== projectId);
    setProjects(remaining);
    if (activeBundle?.project.projectId === projectId) {
      if (remaining.length > 0) {
        await handleSelectProject(remaining[0].projectId);
      } else {
        await loadDemoData();
      }
    }
  };

  const handleMarkAlertRead = async (alertId: string) => {
    setAlerts((prev) => prev.map((a) => (a.alertId === alertId ? { ...a, readStatus: true } : a)));
    if (user && !alertId.startsWith('demo_')) {
      await markAlertReadInFirestore(alertId).catch((err) => console.warn(err));
    }
  };

  const handleRetryProject = async () => {
    if (!activeBundle || !user) return;
    const updated = await retryResearchApi(activeBundle.project.projectId, activeBundle);
    if (user.emailVerified) {
      await saveResearchBundleToFirestore(updated);
    }
    setActiveBundle(updated);
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500">
        Initializing MarketMind AI...
      </div>
    );
  }

  if (!user && !demoMode) {
    return <AuthPage darkMode={darkMode} onToggleTheme={() => setDarkMode((d) => !d)} />;
  }

  const isShowingDemoBundle = !user || activeBundle?.project.dataMode === 'demo_sample';
  const displayName = user?.displayName || (user ? 'Private Researcher' : 'Demo Researcher');
  const unreadAlertsCount = alerts.filter((a) => !a.readStatus).length;

  return (
    <>
      <DashboardLayout
        activeSection={activeSection}
        onNavigate={setActiveSection}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        unreadAlertsCount={unreadAlertsCount}
        onOpenAlerts={() => setAlertsOpen(true)}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        userName={displayName}
        isDemoMode={isShowingDemoBundle}
        onSignOutOrExitDemo={() => {
          if (user) void logout();
          else exitDemoMode();
        }}
        onSwitchToSignIn={exitDemoMode}
      >
        {workspaceLoading ? (
          <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading research workspace...
          </div>
        ) : (
          <>
            {activeSection === 'overview' && (
              <OverviewPage
                userName={displayName}
                projects={projects}
                activeBundle={activeBundle}
                alerts={alerts}
                onNavigate={setActiveSection}
                onSelectProject={(id) => void handleSelectProject(id)}
                onOpenAlerts={() => setAlertsOpen(true)}
              />
            )}

            {activeSection === 'new_research' && (
              <NewResearchPage
                systemStatus={systemStatus}
                onResearchCompleted={handleResearchCompleted}
                onRequireAuthForLiveSave={exitDemoMode}
              />
            )}

            {activeSection === 'market_research' && (
              <MarketResearchView
                bundle={activeBundle}
                onGoNew={() => setActiveSection('new_research')}
                onRetry={() => void handleRetryProject()}
              />
            )}

            {activeSection === 'competitor_analysis' && (
              <CompetitorAnalysisView
                bundle={activeBundle}
                onGoNew={() => setActiveSection('new_research')}
              />
            )}

            {activeSection === 'customer_sentiment' && (
              <CustomerSentimentView
                bundle={activeBundle}
                onGoNew={() => setActiveSection('new_research')}
              />
            )}

            {activeSection === 'market_trends' && (
              <MarketTrendsView
                bundle={activeBundle}
                onGoNew={() => setActiveSection('new_research')}
              />
            )}

            {activeSection === 'ai_insights' && (
              <AIInsightsView
                bundle={activeBundle}
                onGoNew={() => setActiveSection('new_research')}
              />
            )}

            {activeSection === 'research_reports' && (
              <ResearchReportsView
                bundle={activeBundle}
                onGoNew={() => setActiveSection('new_research')}
              />
            )}

            {activeSection === 'saved_research' && (
              <SavedResearchView
                projects={projects}
                searchQuery={searchQuery}
                activeProjectId={activeBundle?.project.projectId}
                onSelectProject={(id) => {
                  void handleSelectProject(id);
                  setActiveSection('market_research');
                }}
                onDeleteProject={(id) => void handleDeleteProject(id)}
                onGoNew={() => setActiveSection('new_research')}
              />
            )}

            {activeSection === 'data_sources' && (
              <DataSourcesView
                bundle={activeBundle}
                onSourceAdded={(newSources) => {
                  if (!activeBundle) return;
                  if (user?.emailVerified && activeBundle.project.dataMode !== 'demo_sample') {
                    void saveSourcesToFirestore(activeBundle.project.projectId, newSources);
                  }
                  setActiveBundle({
                    ...activeBundle,
                    sources: [...newSources, ...activeBundle.sources],
                  });
                }}
              />
            )}

            {activeSection === 'settings' && (
              <SettingsView
                systemStatus={systemStatus}
                onGraniteStatusUpdated={(granite) => {
                  setSystemStatus((prev) => (prev ? { ...prev, ibmGranite: granite } : prev));
                }}
              />
            )}
          </>
        )}
      </DashboardLayout>

      <AlertsDrawer
        open={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        alerts={alerts}
        onMarkRead={(id) => void handleMarkAlertRead(id)}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MarketMindWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
