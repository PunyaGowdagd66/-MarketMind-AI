import React from 'react';
import { ArrowRight, Bell, BookOpen, Plus, Sparkles } from 'lucide-react';
import { DemoDataLabel } from '../components/DemoBanner';
import type { MarketAlert, ResearchBundle, ResearchProject } from '../types/marketmind';
import {
  computeOverviewMetrics,
  extractReportContent,
  extractSentimentOutput,
  extractTrendOutput,
} from '../utils/dashboardMetrics';

export type NavSectionId =
  | 'overview'
  | 'new_research'
  | 'market_research'
  | 'competitor_analysis'
  | 'customer_sentiment'
  | 'market_trends'
  | 'ai_insights'
  | 'research_reports'
  | 'saved_research'
  | 'data_sources'
  | 'settings';

interface OverviewPageProps {
  userName: string;
  projects: ResearchProject[];
  activeBundle: ResearchBundle | null;
  alerts: MarketAlert[];
  onNavigate: (section: NavSectionId) => void;
  onSelectProject: (projectId: string) => void;
  onOpenAlerts: () => void;
}

export function OverviewPage({
  userName,
  projects,
  activeBundle,
  alerts,
  onNavigate,
  onSelectProject,
  onOpenAlerts,
}: OverviewPageProps) {
  const metrics = computeOverviewMetrics(projects, activeBundle, alerts);
  const sentiment = extractSentimentOutput(activeBundle);
  const trend = extractTrendOutput(activeBundle);
  const report = extractReportContent(activeBundle);
  const isDemoActive = activeBundle?.project.dataMode === 'demo_sample';

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {userName}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
            <span>
              {activeBundle
                ? activeBundle.project.title.includes(activeBundle.project.country)
                  ? `Active workspace: ${activeBundle.project.title}`
                  : `Active workspace: ${activeBundle.project.title} (${activeBundle.project.country})`
                : 'Create a new market research project or open a saved study to inspect findings.'}
            </span>
            {isDemoActive && <DemoDataLabel text="DEMO DATA" />}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('new_research')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start"
        >
          <Plus className="w-4 h-4" />
          New Research
        </button>
      </div>

      {/* Real Computed KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed Projects</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {metrics.completedProjectsCount}
            <span className="text-sm font-normal text-slate-400"> / {metrics.totalProjectsCount}</span>
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isDemoActive ? 'DEMO DATA sample study' : 'Stored in workspace'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Analyzed Sources</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {metrics.analyzedSourcesCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isDemoActive ? 'Illustrative demo references' : 'Active project references'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Competitors Tracked</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {metrics.competitorsTrackedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {isDemoActive ? 'Illustrative sample profiles' : 'Compared in active study'}
          </p>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Positive Sentiment</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400">
            {metrics.positiveSentimentPct !== null ? `${metrics.positiveSentimentPct}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {sentiment
              ? `From ${sentiment.distribution.totalAnalyzed} ${isDemoActive ? 'demo' : 'analyzed'} items`
              : 'No feedback analyzed yet'}
          </p>
        </div>
      </div>

      {/* Clear Student/User Workflow Guide */}
      <section
        aria-label="How MarketMind AI Works"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              How to Submit a Research Topic &amp; Understand Market Opportunities
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('new_research')}
            className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
          >
            Start a new study <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              1. Submit Your Research Brief
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Open <strong className="font-medium text-slate-800 dark:text-slate-200">New Research</strong> and enter your product idea, industry, country, target audience, and objective. Optionally attach PDFs, CSV review/trend sheets, chart images, or live news RSS feeds.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              2. Five-Agent Evidence Analysis
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Five specialized agents process your topic sequentially—collecting sources, mapping competitors, classifying customer sentiment, evaluating historical trends, and checking for missing or conflicting evidence.
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800 space-y-1">
            <p className="font-semibold text-slate-900 dark:text-slate-100">
              3. Read Discovered Opportunities
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Inspect <strong className="font-medium text-slate-800 dark:text-slate-200">Market Research</strong> and <strong className="font-medium text-slate-800 dark:text-slate-200">AI Insights</strong> to see actionable opportunities derived from unmet customer needs and competitor gaps, each linked back to cited sources.
            </p>
          </div>
        </div>
      </section>

      {/* Main Split: Recent Projects + Trend & Sentiment Pulse */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Research Projects
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('saved_research')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {projects.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No research projects saved yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('new_research')}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
              >
                Create First Research Project
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {projects.slice(0, 5).map((proj) => {
                const isActive = activeBundle?.project.projectId === proj.projectId;
                return (
                  <div
                    key={proj.projectId}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.projectId);
                            onNavigate('market_research');
                          }}
                          className="text-left text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate block max-w-full"
                        >
                          {proj.title}
                        </button>
                        {proj.dataMode === 'demo_sample' && <DemoDataLabel text="DEMO DATA" />}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>{proj.industry}</span>
                        <span aria-hidden="true">·</span>
                        <span>{proj.country}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{proj.status}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{proj.updatedAt.slice(0, 10)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectProject(proj.projectId);
                        onNavigate('market_research');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {isActive ? 'Inspect Active' : 'Open Dashboard'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Market Trend &amp; Sentiment Summary
              </h2>
              {isDemoActive && <DemoDataLabel text="DEMO DATA" />}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('market_trends')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              Details
            </button>
          </div>

          {activeBundle ? (
            <div className="space-y-4 text-sm">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Trend Direction
                </p>
                <p className="font-semibold capitalize text-slate-900 dark:text-slate-100">
                  {trend?.trendDirection || 'Not evaluated'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {trend?.historicalTrendAnalysis || 'Run the Trend Analysis Agent to evaluate market patterns.'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sentiment Breakdown
                </p>
                {sentiment && sentiment.distribution.totalAnalyzed > 0 ? (
                  <div className="grid grid-cols-3 gap-2 font-mono tabular-nums text-xs">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-slate-500 dark:text-slate-400">Positive</p>
                      <p className="mt-0.5 text-base font-semibold text-teal-600 dark:text-teal-400">
                        {sentiment.distribution.positive}%
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-slate-500 dark:text-slate-400">Neutral</p>
                      <p className="mt-0.5 text-base font-semibold text-slate-700 dark:text-slate-200">
                        {sentiment.distribution.neutral}%
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                      <p className="text-slate-500 dark:text-slate-400">Negative</p>
                      <p className="mt-0.5 text-base font-semibold text-red-600 dark:text-red-400">
                        {sentiment.distribution.negative}%
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No customer reviews analyzed for this project yet.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select or run a research project to display trend and sentiment summaries.
            </p>
          )}
        </div>
      </div>

      {/* Bottom Split: Latest AI Insights + Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Latest AI Insights
              </h2>
              {isDemoActive && <DemoDataLabel text="DEMO DATA" />}
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ai_insights')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              Explore insights
            </button>
          </div>

          {report && report.insights.length > 0 ? (
            <div className="space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
              {report.insights.slice(0, 3).map((ins, i) => (
                <div key={i} className={i > 0 ? 'pt-4' : ''}>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                    <span className="capitalize font-medium text-violet-700 dark:text-violet-300 shrink-0">
                      {ins.category.replace('_', ' ')}
                    </span>
                    <span aria-hidden="true" className="shrink-0">·</span>
                    <span className="truncate">{ins.supportingEvidence}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {ins.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {ins.detail}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Insights will appear here once Agent 5 (Report Generator) finishes synthesizing a project.
            </p>
          )}
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Alerts
              </h2>
              {isDemoActive && <DemoDataLabel text="DEMO DATA" />}
            </div>
            <button
              type="button"
              onClick={onOpenAlerts}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              Manage ({metrics.unreadAlertsCount} unread)
            </button>
          </div>

          {alerts.length > 0 ? (
            <div className="space-y-3">
              {alerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.alertId}
                  className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="uppercase font-semibold">{alert.severity}</span>
                    <span>{alert.readStatus ? 'Read' : 'Unread'}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    {alert.title}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No active alerts in your workspace.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
