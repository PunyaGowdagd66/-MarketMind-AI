import type {
  CustomerSentimentOutput,
  MarketResearchOutput,
  ResearchProject,
  ResearchSource,
  TrendAnalysisOutput,
  TrendPoint,
} from '../../src/types/marketmind';
import { ibmGraniteService } from '../services/ibmGraniteService';
import { extractNumericSeriesFromTexts } from './localFallbackAnalyzer';

export interface TrendAnalysisInput {
  project: ResearchProject;
  sources: ResearchSource[];
  marketResearch: MarketResearchOutput;
  sentiment: CustomerSentimentOutput;
  uploadedSeries: TrendPoint[];
  useGranite: boolean;
}

function isValidTrendOutput(val: unknown): val is Omit<TrendAnalysisOutput, 'analysisEngine' | 'historicalSeries' | 'hasSufficientHistoricalData'> {
  if (!val || typeof val !== 'object') return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.historicalTrendAnalysis === 'string' &&
    typeof obj.trendDirection === 'string' &&
    typeof obj.confidenceExplanation === 'string' &&
    typeof obj.dataLimitations === 'string' &&
    Array.isArray(obj.trends)
  );
}

export async function runTrendAnalysisAgent(input: TrendAnalysisInput): Promise<TrendAnalysisOutput> {
  const availableSources = input.sources.filter((s) => s.verificationStatus !== 'unavailable');
  const extractedSeries =
    input.uploadedSeries.length > 0
      ? input.uploadedSeries
      : extractNumericSeriesFromTexts(availableSources.map((s) => s.contentSummary));

  const hasSufficientHistoricalData = extractedSeries.length >= 4;

  // Compute transparent linear projection ONLY if >= 4 real historical data points exist
  const seriesWithForecast: TrendPoint[] = [...extractedSeries];
  if (hasSufficientHistoricalData) {
    const first = extractedSeries[0].actualValue ?? 0;
    const last = extractedSeries[extractedSeries.length - 1].actualValue ?? 0;
    const step = (last - first) / Math.max(1, extractedSeries.length - 1);
    seriesWithForecast.push({
      period: 'Next Period (Est.)',
      forecastValue: Math.max(0, Math.round((last + step) * 10) / 10),
      unit: extractedSeries[0].unit || 'Value',
    });
    seriesWithForecast.push({
      period: 'Period +2 (Est.)',
      forecastValue: Math.max(0, Math.round((last + step * 2) * 10) / 10),
      unit: extractedSeries[0].unit || 'Value',
    });
  }

  if (input.useGranite && ibmGraniteService.isConfigured()) {
    const prompt = `You are Agent 4 (Trend Analysis Agent) in MarketMind AI.
STRICT RULE: Never present guesses as confirmed predictions. Do NOT invent numerical historical series or numerical forecasts if historical data points are fewer than 4. If historical data is insufficient, explain the limitation clearly and provide qualitative trend observations only.

Product: ${input.project.product}
Industry: ${input.project.industry}
Country: ${input.project.country}
Market Overview: ${input.marketResearch.marketOverview}
Sentiment Distribution: Positive ${input.sentiment.distribution.positive}%, Negative ${input.sentiment.distribution.negative}%, Neutral ${input.sentiment.distribution.neutral}% (Total: ${input.sentiment.distribution.totalAnalyzed})
Historical Numeric Data Points Provided: ${hasSufficientHistoricalData ? JSON.stringify(extractedSeries) : 'Insufficient (fewer than 4 historical numeric points)'}

Return STRICT JSON:
{
  "historicalTrendAnalysis": "string",
  "trendDirection": "growing" | "stable" | "declining" | "uncertain",
  "forecastAssumptions": ["string"],
  "confidenceExplanation": "string",
  "dataLimitations": "string",
  "potentialOpportunities": ["string"],
  "potentialRisks": ["string"],
  "trends": [
    {
      "trendName": "string",
      "trendDirection": "growing" | "stable" | "declining" | "uncertain",
      "observations": "string",
      "forecast": "string",
      "assumptions": "string",
      "confidenceExplanation": "string"
    }
  ]
}`;

    const parsed = await ibmGraniteService.generateJson(
      { prompt, maxNewTokens: 1500, temperature: 0.2 },
      isValidTrendOutput
    );

    const safeDirection = (['growing', 'stable', 'declining', 'uncertain'].includes(parsed.trendDirection)
      ? parsed.trendDirection
      : 'uncertain') as TrendAnalysisOutput['trendDirection'];

    return {
      historicalTrendAnalysis: parsed.historicalTrendAnalysis,
      trendDirection: safeDirection,
      hasSufficientHistoricalData,
      historicalSeries: hasSufficientHistoricalData ? seriesWithForecast : [],
      forecastAssumptions: Array.isArray(parsed.forecastAssumptions) ? parsed.forecastAssumptions.slice(0, 6) : [],
      confidenceExplanation: parsed.confidenceExplanation,
      dataLimitations: parsed.dataLimitations,
      potentialOpportunities: Array.isArray(parsed.potentialOpportunities) ? parsed.potentialOpportunities.slice(0, 6) : [],
      potentialRisks: Array.isArray(parsed.potentialRisks) ? parsed.potentialRisks.slice(0, 6) : [],
      trends: parsed.trends.slice(0, 6).map((t) => ({
        trendName: String(t.trendName || 'Observed Market Pattern').slice(0, 160),
        trendDirection: (['growing', 'stable', 'declining', 'uncertain'].includes(t.trendDirection)
          ? t.trendDirection
          : 'uncertain') as TrendAnalysisOutput['trendDirection'],
        observations: String(t.observations || '').slice(0, 2000),
        forecast: String(t.forecast || 'Qualitative outlook only due to limited historical points.').slice(0, 1500),
        assumptions: String(t.assumptions || 'Requires longitudinal verified time-series data.').slice(0, 1500),
        confidenceExplanation: String(t.confidenceExplanation || 'Directional estimate only.').slice(0, 1500),
      })),
      analysisEngine: 'ibm_granite',
    };
  }

  let computedDirection: TrendAnalysisOutput['trendDirection'] = 'uncertain';
  if (hasSufficientHistoricalData) {
    const first = extractedSeries[0].actualValue ?? 0;
    const last = extractedSeries[extractedSeries.length - 1].actualValue ?? 0;
    if (last > first * 1.05) computedDirection = 'growing';
    else if (last < first * 0.95) computedDirection = 'declining';
    else computedDirection = 'stable';
  }

  const limitationText = hasSufficientHistoricalData
    ? `Quantitative trend computed from ${extractedSeries.length} uploaded/extracted data points; two-period linear extrapolation is an estimate, not a guarantee.`
    : `Insufficient historical time-series data (${extractedSeries.length} numeric point(s) found; at least 4 periods are required for numerical forecasting). Qualitative observations are shown instead.`;

  return {
    historicalTrendAnalysis: hasSufficientHistoricalData
      ? `Uploaded time-series contains ${extractedSeries.length} periods moving from ${extractedSeries[0].actualValue} (${extractedSeries[0].period}) to ${extractedSeries[extractedSeries.length - 1].actualValue} (${extractedSeries[extractedSeries.length - 1].period}).`
      : `Qualitative assessment based on ${availableSources.length} collected source(s) and ${input.sentiment.distribution.totalAnalyzed} analyzed feedback item(s). Numerical forecasting is withheld because fewer than 4 historical time-series periods were provided.`,
    trendDirection: computedDirection,
    hasSufficientHistoricalData,
    historicalSeries: hasSufficientHistoricalData ? seriesWithForecast : [],
    forecastAssumptions: [
      hasSufficientHistoricalData
        ? 'Linear projection assumes past period-over-period trajectory continues without external market shocks.'
        : 'No numerical forecast generated without >= 4 historical periods.',
      'Sentiment signals reflect only the uploaded/collected sources for this project.',
    ],
    confidenceExplanation: hasSufficientHistoricalData
      ? 'Moderate statistical confidence based strictly on user-supplied CSV time series.'
      : 'Low quantitative confidence; upload a multi-period CSV dataset (at least 4 periods) to enable numerical trend charting.',
    dataLimitations: limitationText,
    potentialOpportunities: input.marketResearch.opportunities.slice(0, 4),
    potentialRisks: input.marketResearch.challenges.slice(0, 4),
    trends: [
      {
        trendName: `${input.project.industry} Momentum in ${input.project.country}`,
        trendDirection: computedDirection,
        observations: hasSufficientHistoricalData
          ? `Numeric series spans ${extractedSeries.length} periods.`
          : `Observed ${availableSources.length} source(s); awaiting longitudinal dataset for quantitative tracking.`,
        forecast: hasSufficientHistoricalData
          ? `Directional linear estimate continues toward ${seriesWithForecast[seriesWithForecast.length - 1].forecastValue}.`
          : 'Qualitative monitoring recommended; numerical forecast omitted to avoid unsubstantiated guesses.',
        assumptions: 'Assumes uploaded/collected sources accurately represent target segment conditions.',
        confidenceExplanation: limitationText,
      },
    ],
    analysisEngine: 'deterministic_local',
  };
}
