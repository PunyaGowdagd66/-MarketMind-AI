import React from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import {
  CompetitorFeatureChart,
  SentimentDistributionChart,
  TrendForecastChart,
} from '../charts/MarketCharts';
import { DemoDataLabel } from '../components/DemoBanner';
import type { ResearchBundle } from '../types/marketmind';
import {
  extractMarketResearchOutput,
  extractReportContent,
  extractSentimentOutput,
  extractTrendOutput,
} from '../utils/dashboardMetrics';

function EmptyAnalysisState({ message, onGoNew }: { message: string; onGoNew: () => void }) {
  return (
    <div className="p-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
      <p className="text-sm text-slate-600 dark:text-slate-400">{message}</p>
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

export function MarketResearchView({
  bundle,
  onGoNew,
  onRetry,
}: {
  bundle: ResearchBundle | null;
  onGoNew: () => void;
  onRetry?: () => void;
}) {
  const mr = extractMarketResearchOutput(bundle);
  if (!bundle || !mr) {
    return (
      <EmptyAnalysisState
        message="No market research overview available yet. Run or select a research project."
        onGoNew={onGoNew}
      />
    );
  }

  const hasFailedAgent = bundle.agentResults.some((a) => a.status === 'failed');
  const isDemo = bundle.project.dataMode === 'demo_sample';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Market Overview
            </h1>
            {isDemo && <DemoDataLabel text="DEMO DATA" />}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {bundle.project.title} · {bundle.project.industry} · {bundle.project.country} · Engine: {mr.analysisEngine.replace('_', ' ')}
          </p>
        </div>
        {hasFailedAgent && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Failed Stages
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Industry Summary & Overview</h2>
          <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{mr.marketOverview}</p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{mr.industrySummary}</p>
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Opportunities are identified by combining unmet customer needs, demand drivers, and competitor feature gaps grounded in the project&apos;s cited sources.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-semibold text-teal-700 dark:text-teal-400">Key Opportunities</h3>
              <ul className="mt-2 space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {mr.opportunities.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">Major Challenges</h3>
              <ul className="mt-2 space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {mr.challenges.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Market Characteristics & Drivers</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
            {[...mr.marketCharacteristics, ...mr.marketDrivers].map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Information Gaps & Sources</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
            {mr.missingInformation.length > 0 ? (
              mr.missingInformation.map((m, i) => <li key={i}>{m}</li>)
            ) : (
              <li>No major data gaps flagged for the current scope.</li>
            )}
          </ul>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Supporting sources ({bundle.sources.length}): {mr.sourceReferences.slice(0, 4).join(', ') || 'None'}
          </p>
        </div>
      </div>
    </div>
  );
}

export function CompetitorAnalysisView({
  bundle,
  onGoNew,
}: {
  bundle: ResearchBundle | null;
  onGoNew: () => void;
}) {
  if (!bundle) {
    return <EmptyAnalysisState message="Select or run a research project to inspect competitors." onGoNew={onGoNew} />;
  }

  const isDemo = bundle.project.dataMode === 'demo_sample';

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Competitor Comparison</h1>
          {isDemo && <DemoDataLabel text="DEMO DATA" />}
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {bundle.project.title} · {bundle.competitors.length} tracked competitor(s)
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Documented Capabilities & Source Coverage
          </h2>
          {isDemo && <DemoDataLabel text="DEMO DATA" />}
        </div>
        <CompetitorFeatureChart competitors={bundle.competitors} />
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Competitor</th>
                <th className="py-3 px-4">Category & Positioning</th>
                <th className="py-3 px-4">Published Pricing</th>
                <th className="py-3 px-4">Key Features</th>
                <th className="py-3 px-4">Sources</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bundle.competitors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-slate-500 dark:text-slate-400">
                    No competitor profiles extracted yet. Add competitor names or upload a competitor comparison CSV.
                  </td>
                </tr>
              ) : (
                bundle.competitors.map((comp) => (
                  <tr key={comp.competitorId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 align-top">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {comp.name}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{comp.category || '—'}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{comp.positioning}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-300">
                      {comp.publishedPricing}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {comp.features.join(', ') || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">
                      {comp.sourceReferences.join(', ') || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function CustomerSentimentView({
  bundle,
  onGoNew,
}: {
  bundle: ResearchBundle | null;
  onGoNew: () => void;
}) {
  const sentiment = extractSentimentOutput(bundle);
  if (!bundle || !sentiment) {
    return (
      <EmptyAnalysisState
        message="No customer sentiment output available. Run a project with customer reviews or RSS sources."
        onGoNew={onGoNew}
      />
    );
  }

  const isDemo = bundle.project.dataMode === 'demo_sample';

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Customer Sentiment Analysis</h1>
          {isDemo && <DemoDataLabel text="DEMO DATA" />}
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {bundle.project.title} · {sentiment.distribution.totalAnalyzed} analyzed item(s)
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Sentiment Distribution</h2>
            {isDemo && <DemoDataLabel text="DEMO DATA" />}
          </div>
          <SentimentDistributionChart sentiment={sentiment} />
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{sentiment.evidenceSummary}</p>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <h3 className="text-sm font-semibold text-teal-700 dark:text-teal-400">Appreciated Themes</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {sentiment.positiveThemes.length > 0 ? (
                  sentiment.positiveThemes.map((t, i) => <li key={i}>{t}</li>)
                ) : (
                  <li className="text-slate-400">None detected</li>
                )}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-red-700 dark:text-red-400">Recurring Complaints</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
                {sentiment.negativeThemes.length > 0 ? (
                  sentiment.negativeThemes.map((t, i) => <li key={i}>{t}</li>)
                ) : (
                  <li className="text-slate-400">None detected</li>
                )}
              </ul>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Customer Expectations</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
              {sentiment.customerExpectations.length > 0 ? (
                sentiment.customerExpectations.map((e, i) => <li key={i}>{e}</li>)
              ) : (
                <li className="text-slate-400">Upload customer reviews to surface specific expectations.</li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Analyzed Review Evidence</h2>
        {bundle.feedback.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No individual review records stored.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {bundle.feedback.map((fb) => (
              <div key={fb.feedbackId} className="py-3 space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`font-semibold uppercase ${
                      fb.sentiment === 'positive'
                        ? 'text-teal-600 dark:text-teal-400'
                        : fb.sentiment === 'negative'
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {fb.sentiment}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">{fb.themes.join(', ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-400">{fb.sourceReference}</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-200">{fb.reviewText}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function MarketTrendsView({
  bundle,
  onGoNew,
}: {
  bundle: ResearchBundle | null;
  onGoNew: () => void;
}) {
  const trend = extractTrendOutput(bundle);
  if (!bundle || !trend) {
    return (
      <EmptyAnalysisState
        message="No market trend analysis available yet. Run a research project to inspect trends."
        onGoNew={onGoNew}
      />
    );
  }

  const isDemo = bundle.project.dataMode === 'demo_sample';

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Market Trends & Forecast</h1>
          {isDemo && <DemoDataLabel text="DEMO DATA" />}
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {bundle.project.title} · Overall direction: <span className="capitalize font-semibold">{trend.trendDirection}</span>
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Historical & Projected Trajectory</h2>
          {isDemo && <DemoDataLabel text="DEMO DATA" />}
        </div>
        <TrendForecastChart trend={trend} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs text-slate-600 dark:text-slate-400">
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Forecast Assumptions</p>
            <ul className="list-disc pl-4 space-y-1">
              {trend.forecastAssumptions.map((a, i) => (
                <li key={i}>{a}</li>
              ))}
            </ul>
          </div>
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <p className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Confidence & Limitations</p>
            <p>{trend.confidenceExplanation}</p>
            <p className="mt-1 text-slate-500 dark:text-slate-400">{trend.dataLimitations}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bundle.trends.map((tr) => (
          <div
            key={tr.trendId}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="uppercase font-semibold text-blue-600 dark:text-blue-400">{tr.trendDirection}</span>
              <span className="tabular-nums">{tr.createdAt.slice(0, 10)}</span>
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{tr.trendName}</h3>
            <p className="text-sm text-slate-700 dark:text-slate-300">{tr.observations}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold">Outlook:</span> {tr.forecast}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold">Assumptions:</span> {tr.assumptions}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AIInsightsView({
  bundle,
  onGoNew,
}: {
  bundle: ResearchBundle | null;
  onGoNew: () => void;
}) {
  const report = extractReportContent(bundle);
  if (!bundle || !report) {
    return (
      <EmptyAnalysisState
        message="No synthesized AI insights available yet. Run a project first."
        onGoNew={onGoNew}
      />
    );
  }

  const isDemo = bundle.project.dataMode === 'demo_sample';

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">AI Insights & Strategic Synthesis</h1>
          {isDemo && <DemoDataLabel text="DEMO DATA" />}
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {bundle.project.title} · Generated by: {report.generatedBy.replace('_', ' ')}
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Executive Synthesis</h2>
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{report.executiveSummary}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 italic">{report.disclaimer}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {report.insights.map((ins, idx) => (
          <div
            key={idx}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-400">
              {ins.category.replace('_', ' ')}
            </p>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">{ins.title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">{ins.detail}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
              Evidence: {ins.supportingEvidence}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Strategic Recommendations</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
            {report.recommendations.map((rec, i) => (
              <li key={i}>{rec}</li>
            ))}
          </ul>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Conflicting Signals & Limitations</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400 list-disc pl-5">
            {[...report.conflictingInformation, ...report.researchLimitations].map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {bundle.sources.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">Linked Source Explorer</h3>
          <div className="space-y-2 text-xs">
            {bundle.sources.slice(0, 8).map((s) => (
              <div key={s.sourceId} className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-none">
                <span className="text-slate-700 dark:text-slate-300 truncate">{s.sourceName}</span>
                {s.sourceURL ? (
                  <a
                    href={s.sourceURL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline shrink-0"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span className="text-slate-400 shrink-0">{s.sourceType}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
