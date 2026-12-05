import type {
  CompetitorAnalysisOutput,
  CustomerSentimentOutput,
  MarketAlert,
  ResearchProject,
  ResearchSource,
  TrendAnalysisOutput,
} from '../../src/types/marketmind';
import { makeId } from '../utils/validation';

export function generateEvidenceAlerts(params: {
  project: ResearchProject;
  sources: ResearchSource[];
  competitors: CompetitorAnalysisOutput;
  sentiment: CustomerSentimentOutput;
  trends: TrendAnalysisOutput;
}): MarketAlert[] {
  const alerts: MarketAlert[] = [];
  const now = new Date().toISOString();

  if (params.sentiment.distribution.totalAnalyzed > 0 && params.sentiment.distribution.negative >= 35) {
    alerts.push({
      alertId: makeId('alert'),
      userId: params.project.userId,
      projectId: params.project.projectId,
      title: `Elevated Negative Sentiment (${params.sentiment.distribution.negative}%)`,
      description: `Triggered because ${params.sentiment.distribution.negative}% of ${params.sentiment.distribution.totalAnalyzed} analyzed feedback items were classified negative. Top themes: ${params.sentiment.negativeThemes.slice(0, 3).join(', ') || 'General complaints'}.`,
      severity: 'high',
      readStatus: false,
      createdAt: now,
    });
  }

  if (params.trends.trendDirection === 'growing') {
    alerts.push({
      alertId: makeId('alert'),
      userId: params.project.userId,
      projectId: params.project.projectId,
      title: `Growing Market Momentum Detected`,
      description: `Trend Analysis Agent identified a growing trajectory for ${params.project.product}. ${params.trends.historicalTrendAnalysis.slice(0, 220)}`,
      severity: 'medium',
      readStatus: false,
      createdAt: now,
    });
  } else if (params.trends.trendDirection === 'declining') {
    alerts.push({
      alertId: makeId('alert'),
      userId: params.project.userId,
      projectId: params.project.projectId,
      title: `Declining Trend Warning`,
      description: `Trend Analysis Agent detected declining indicators in the supplied data: ${params.trends.historicalTrendAnalysis.slice(0, 220)}`,
      severity: 'high',
      readStatus: false,
      createdAt: now,
    });
  }

  const verifiedCount = params.sources.filter((s) => s.verificationStatus === 'verified' || s.verificationStatus === 'user_provided').length;
  if (verifiedCount > 0) {
    alerts.push({
      alertId: makeId('alert'),
      userId: params.project.userId,
      projectId: params.project.projectId,
      title: `${verifiedCount} Source(s) Ingested for ${params.project.title}`,
      description: `Latest source retrieval completed at ${now}. All findings link directly to the stored source explorer.`,
      severity: 'low',
      readStatus: false,
      createdAt: now,
    });
  }

  if (params.competitors.competitors.length > 0) {
    const missingPricing = params.competitors.competitors.filter((c) =>
      c.publishedPricing.toLowerCase().includes('not published')
    );
    if (missingPricing.length > 0) {
      alerts.push({
        alertId: makeId('alert'),
        userId: params.project.userId,
        projectId: params.project.projectId,
        title: `Competitor Pricing Gap (${missingPricing.length} Brand${missingPricing.length > 1 ? 's' : ''})`,
        description: `Published pricing was not found in retrieved sources for: ${missingPricing.map((c) => c.name).join(', ')}. Upload pricing sheets to refine comparisons.`,
        severity: 'low',
        readStatus: false,
        createdAt: now,
      });
    }
  }

  return alerts;
}
