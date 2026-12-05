import type {
  CustomerSentimentOutput,
  MarketAlert,
  MarketResearchOutput,
  MarketTrend,
  ReportContent,
  ResearchBundle,
  ResearchProject,
  TrendAnalysisOutput,
} from '../types/marketmind';

export interface OverviewSummaryMetrics {
  completedProjectsCount: number;
  totalProjectsCount: number;
  analyzedSourcesCount: number;
  competitorsTrackedCount: number;
  positiveSentimentPct: number | null;
  unreadAlertsCount: number;
}

export function computeOverviewMetrics(
  projects: ResearchProject[],
  activeBundle: ResearchBundle | null,
  alerts: MarketAlert[]
): OverviewSummaryMetrics {
  const completedProjectsCount = projects.filter((p) => p.status === 'completed').length;
  const analyzedSourcesCount = activeBundle
    ? activeBundle.sources.filter((s) => s.verificationStatus !== 'unavailable').length
    : 0;
  const competitorsTrackedCount = activeBundle ? activeBundle.competitors.length : 0;

  let positiveSentimentPct: number | null = null;
  if (activeBundle) {
    const sentimentAgent = activeBundle.agentResults.find((a) => a.agentType === 'customer_sentiment');
    const out = sentimentAgent?.output as unknown as CustomerSentimentOutput | undefined;
    if (out?.distribution && out.distribution.totalAnalyzed > 0) {
      positiveSentimentPct = out.distribution.positive;
    }
  }

  const unreadAlertsCount = alerts.filter((a) => !a.readStatus).length;

  return {
    completedProjectsCount,
    totalProjectsCount: projects.length,
    analyzedSourcesCount,
    competitorsTrackedCount,
    positiveSentimentPct,
    unreadAlertsCount,
  };
}

export function extractMarketResearchOutput(bundle: ResearchBundle | null): MarketResearchOutput | null {
  if (!bundle) return null;
  const agent = bundle.agentResults.find((a) => a.agentType === 'market_research');
  if (!agent || agent.status !== 'completed') return null;
  return agent.output as unknown as MarketResearchOutput;
}

export function extractSentimentOutput(bundle: ResearchBundle | null): CustomerSentimentOutput | null {
  if (!bundle) return null;
  const agent = bundle.agentResults.find((a) => a.agentType === 'customer_sentiment');
  if (!agent || agent.status !== 'completed') return null;
  return agent.output as unknown as CustomerSentimentOutput;
}

export function extractTrendOutput(bundle: ResearchBundle | null): TrendAnalysisOutput | null {
  if (!bundle) return null;
  const agent = bundle.agentResults.find((a) => a.agentType === 'trend_analysis');
  if (!agent || agent.status !== 'completed') return null;
  return agent.output as unknown as TrendAnalysisOutput;
}

export function extractReportContent(bundle: ResearchBundle | null): ReportContent | null {
  if (!bundle) return null;
  if (bundle.reports.length > 0) return bundle.reports[0].reportContent;
  const agent = bundle.agentResults.find((a) => a.agentType === 'report_generator');
  if (!agent || agent.status !== 'completed') return null;
  return agent.output as unknown as ReportContent;
}

export function filterProjectsByQuery(projects: ResearchProject[], query: string): ResearchProject[] {
  const q = query.trim().toLowerCase();
  if (!q) return projects;
  return projects.filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.product.toLowerCase().includes(q) ||
      p.industry.toLowerCase().includes(q) ||
      p.country.toLowerCase().includes(q)
  );
}

export function summarizeTrendDirection(trends: MarketTrend[]): string {
  if (trends.length === 0) return 'No trend data';
  const growing = trends.filter((t) => t.trendDirection === 'growing').length;
  const declining = trends.filter((t) => t.trendDirection === 'declining').length;
  if (growing > declining) return 'Growing';
  if (declining > growing) return 'Declining';
  return trends[0].trendDirection;
}
