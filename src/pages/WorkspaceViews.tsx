import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Globe,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { DemoDataLabel } from '../components/DemoBanner';
import { useAuth } from '../context/AuthContext';
import { addUrlOrRssSourceApi, downloadReportExport, testGraniteConnectionApi } from '../services/apiClient';
import { updateUserProfileName } from '../services/firestoreService';
import type {
  ResearchBundle,
  ResearchProject,
  ResearchSource,
  SystemStatusResponse,
} from '../types/marketmind';
import { extractReportContent, filterProjectsByQuery } from '../utils/dashboardMetrics';

export function ResearchReportsView({
  bundle,
  onGoNew,
}: {
  bundle: ResearchBundle | null;
  onGoNew: () => void;
}) {
  const [downloading, setDownloading] = useState<'pdf' | 'csv' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reportContent = extractReportContent(bundle);

  if (!bundle || !reportContent) {
    return (
      <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          No generated research report found for the current project.
        </p>
        <button
          type="button"
          onClick={onGoNew}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
        >
          Start New Research
        </button>
      </div>
    );
  }

  const isDemo = bundle.project.dataMode === 'demo_sample';

  const handleDownload = async (format: 'pdf' | 'csv') => {
    setError(null);
    setDownloading(format);
    try {
      await downloadReportExport(bundle, format);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Research Reports</h1>
            {isDemo && <DemoDataLabel text="DEMO DATA" />}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Download full 13-section executive PDF reports or structured CSV exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('pdf')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            {downloading === 'pdf' ? 'Generating PDF...' : 'Download PDF Report'}
          </button>
          <button
            type="button"
            disabled={downloading !== null}
            onClick={() => handleDownload('csv')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {downloading === 'csv' ? 'Exporting CSV...' : 'Export CSV Data'}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              MarketMind AI Executive Report · Generated {bundle.reports[0]?.createdAt.slice(0, 10) || bundle.project.updatedAt.slice(0, 10)}
            </p>
            {isDemo && <DemoDataLabel text="DEMO DATA" />}
          </div>
          <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
            {bundle.reports[0]?.reportTitle || bundle.project.title}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {reportContent.disclaimer}
          </p>
        </div>

        <section className="space-y-1.5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">01. Executive Summary</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{reportContent.executiveSummary}</p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">02. Research Objective</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{bundle.project.objective}</p>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">03. Market Overview & Competitor Context</h3>
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{reportContent.marketOverview}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{reportContent.competitorSummary}</p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <section>
            <h3 className="text-sm font-semibold text-teal-700 dark:text-teal-400">04. Business Opportunities</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
              {reportContent.opportunities.map((op, i) => (
                <li key={i}>{op}</li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">05. Potential Risks</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
              {reportContent.risks.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </section>
        </div>

        <section>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">06. Strategic Recommendations</h3>
          <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
            {reportContent.recommendations.map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </section>

        <section className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">07. Limitations & Sources</h3>
          <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400 list-disc pl-5">
            {reportContent.researchLimitations.map((lim, i) => (
              <li key={i}>{lim}</li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            Sources cited ({reportContent.sourceReferences.length}): {reportContent.sourceReferences.join(' · ')}
          </p>
        </section>
      </article>
    </div>
  );
}

export function SavedResearchView({
  projects,
  searchQuery,
  activeProjectId,
  onSelectProject,
  onDeleteProject,
  onGoNew,
}: {
  projects: ResearchProject[];
  searchQuery: string;
  activeProjectId?: string;
  onSelectProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onGoNew: () => void;
}) {
  const filtered = filterProjectsByQuery(projects, searchQuery);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Saved Research Projects</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filtered.length} project(s) matching current filter
          </p>
        </div>
        <button
          type="button"
          onClick={onGoNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" />
          New Research
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No matching projects found.
          </div>
        ) : (
          filtered.map((p) => (
            <div key={p.projectId} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  {p.dataMode === 'demo_sample' && <DemoDataLabel text="DEMO DATA" />}
                  <span>{p.industry}</span>
                  <span aria-hidden="true">·</span>
                  <span>{p.country}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{p.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{p.updatedAt.slice(0, 10)}</span>
                </div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white truncate">{p.title}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1">{p.objective}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectProject(p.projectId)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    activeProjectId === p.projectId
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {activeProjectId === p.projectId ? 'Active Workspace' : 'Open'}
                </button>
                {p.dataMode !== 'demo_sample' && (
                  <button
                    type="button"
                    aria-label={`Delete ${p.title}`}
                    onClick={() => onDeleteProject(p.projectId)}
                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function DataSourcesView({
  bundle,
  onSourceAdded,
}: {
  bundle: ResearchBundle | null;
  onSourceAdded: (sources: ResearchSource[]) => void;
}) {
  const { user } = useAuth();
  const [urlInput, setUrlInput] = useState('');
  const [mode, setMode] = useState<'url' | 'rss'>('url');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundle || !user) return;
    setError(null);
    setLoading(true);
    try {
      const res = await addUrlOrRssSourceApi(bundle.project.projectId, {
        mode,
        url: urlInput.trim(),
      });
      if ('sources' in res) {
        onSourceAdded(res.sources);
      } else {
        onSourceAdded([res]);
      }
      setUrlInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to retrieve source URL.');
    } finally {
      setLoading(false);
    }
  };

  if (!bundle) {
    return (
      <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500 dark:text-slate-400">
        Select or create a research project to inspect and manage its data sources.
      </div>
    );
  }

  const isDemo = bundle.project.dataMode === 'demo_sample';

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Data Sources & Source Explorer</h1>
          {isDemo && <DemoDataLabel text="DEMO DATA" />}
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {bundle.project.title} · Transparent retrieval timestamps, verification status, and source links.
        </p>
      </div>

      {user && bundle.project.dataMode !== 'demo_sample' && (
        <form
          onSubmit={handleAddUrl}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
        >
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setMode('url')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                mode === 'url' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Public URL
            </button>
            <button
              type="button"
              onClick={() => setMode('rss')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                mode === 'rss' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              RSS Feed
            </button>
          </div>

          <input
            type="url"
            required
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder={mode === 'rss' ? 'https://example.com/news/rss.xml' : 'https://example.com/market-report'}
            className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            <Globe className="w-3.5 h-3.5" />
            {loading ? 'Fetching...' : 'Fetch Source'}
          </button>
        </form>
      )}

      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {bundle.sources.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No sources recorded yet for this project.
          </div>
        ) : (
          bundle.sources.map((src) => (
            <div key={src.sourceId} className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span className="uppercase font-semibold">{src.sourceType.replace('_', ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{src.verificationStatus.replace('_', ' ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Retrieved {src.retrievedAt.slice(0, 10)}</span>
                </div>
                {src.sourceURL && (
                  <a
                    href={src.sourceURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Visit source <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">{src.sourceName}</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{src.contentSummary}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function SettingsView({
  systemStatus,
  onGraniteStatusUpdated,
}: {
  systemStatus: SystemStatusResponse | null;
  onGraniteStatusUpdated?: (granite: SystemStatusResponse['ibmGranite']) => void;
}) {
  const { user, updateDisplayName, logout } = useAuth();
  const [name, setName] = useState(user?.displayName || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [testingGranite, setTestingGranite] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;
    setSaving(true);
    setSavedMsg(null);
    setProfileError(null);
    try {
      await updateDisplayName(name);
      if (user.emailVerified) {
        await updateUserProfileName(user.uid, name);
      }
      setSavedMsg('Profile name updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestGranite = async () => {
    setTestingGranite(true);
    setTestError(null);
    try {
      const updated = await testGraniteConnectionApi();
      onGraniteStatusUpdated?.(updated);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'IBM Granite connection test failed.');
    } finally {
      setTestingGranite(false);
    }
  };

  const ibm = systemStatus?.ibmGranite;
  const graniteStatusLabel = !ibm?.configured
    ? 'Not Connected (Credentials Not Configured)'
    : ibm.connectionVerified
    ? 'Connected & Verified (Server-Side IBM watsonx.ai)'
    : 'Not Connected — Credentials Configured, Not Tested Yet';

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Account & Integration Settings</h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Manage your public display profile and inspect server-side IBM watsonx.ai and Firebase connectivity.
        </p>
      </div>

      {/* User Account */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">User Profile</h2>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400">
            <ShieldCheck className="w-4 h-4" />
            Email Hidden for Privacy
          </span>
        </div>

        {user ? (
          <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <p className="font-semibold text-slate-800 dark:text-slate-100">Private Account Status</p>
              <p>
                Personal email addresses are hidden from the public-facing workspace profile for student-project demo privacy.
              </p>
              <p className="text-slate-500 dark:text-slate-400">
                Verification status: {user.emailVerified ? 'Verified account' : 'Email verification pending'}
              </p>
            </div>
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Public Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Sign Out
              </button>
            </div>
            {savedMsg && <p className="text-xs text-teal-600 dark:text-teal-400">{savedMsg}</p>}
            {profileError && <p className="text-xs text-red-600 dark:text-red-400">{profileError}</p>}
          </form>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Currently viewing in Demo Mode. Sign in with Google or Email to manage your private account and Firestore workspace. No personal email address is displayed publicly.
          </p>
        )}
      </div>

      {/* IBM Granite & Firebase Configuration Status */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            IBM Granite (watsonx.ai) Server Status
          </h2>
          {ibm?.connectionVerified ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
              <CheckCircle2 className="w-4 h-4" />
              Verified Connected
            </span>
          ) : (
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Not Connected
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 dark:text-slate-400">Connection Status</p>
            <p className="mt-1 font-semibold text-slate-900 dark:text-white">
              {graniteStatusLabel}
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <p className="text-xs text-slate-500 dark:text-slate-400">Configured Model Identifier</p>
            <p className="mt-1 font-mono text-xs text-slate-800 dark:text-slate-200">
              {ibm?.modelId || 'Not configured'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={!user || testingGranite}
            onClick={() => void handleTestGranite()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {testingGranite ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            {testingGranite ? 'Testing Server Connection...' : 'Test IBM Granite Connection'}
          </button>
          {!user && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Sign in to run a live server-side IBM Granite connection test.
            </span>
          )}
        </div>

        {ibm?.lastTestMessage && (
          <div
            role="status"
            className={`p-3 rounded-lg text-xs border ${
              ibm.connectionVerified
                ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200'
                : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
            }`}
          >
            <p>{ibm.lastTestMessage}</p>
            {ibm.lastTestedAt && (
              <p className="mt-1 opacity-80 tabular-nums">Last checked: {ibm.lastTestedAt}</p>
            )}
          </div>
        )}

        {testError && (
          <p className="text-xs text-red-600 dark:text-red-400">{testError}</p>
        )}

        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <p className="font-semibold text-slate-800 dark:text-slate-200">
            How API secrets stay server-side:
          </p>
          <p>
            IBM watsonx.ai secrets (<code className="font-mono">WATSONX_API_KEY</code>, <code className="font-mono">WATSONX_PROJECT_ID</code>,{' '}
            <code className="font-mono">WATSONX_URL</code>, <code className="font-mono">WATSONX_MODEL_ID</code>, and{' '}
            <code className="font-mono">WATSONX_API_VERSION</code>) are stored strictly in the Node.js server environment and are never included in browser code or client bundles.
          </p>
        </div>
      </div>
    </div>
  );
}

