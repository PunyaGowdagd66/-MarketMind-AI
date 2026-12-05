import type {
  AgentResult,
  AgentType,
  CompetitorAnalysisOutput,
  CompetitorRecord,
  CustomerFeedback,
  CustomerSentimentOutput,
  MarketResearchOutput,
  MarketTrend,
  ReportContent,
  ResearchBundle,
  ResearchProject,
  ResearchReport,
  ResearchSource,
  TrendAnalysisOutput,
  TrendPoint,
} from '../../src/types/marketmind';
import { runCompetitorAnalysisAgent } from '../agents/competitorAnalysisAgent';
import { runCustomerSentimentAgent } from '../agents/customerSentimentAgent';
import { runMarketResearchAgent } from '../agents/marketResearchAgent';
import { runReportGeneratorAgent } from '../agents/reportGeneratorAgent';
import { runTrendAnalysisAgent } from '../agents/trendAnalysisAgent';
import { logServerEvent, makeId } from '../utils/validation';
import { generateEvidenceAlerts } from '../services/alertsService';
import { ibmGraniteService } from '../services/ibmGraniteService';
import { collectProjectSources } from '../services/sourceCollectionService';

const activeJobs = new Set<string>();

export interface OrchestrationOptions {
  project: ResearchProject;
  sources: ResearchSource[];
  extractedReviews?: string[];
  uploadedSeries?: TrendPoint[];
  collectLiveRss?: boolean;
  allowDeterministicFallback?: boolean;
  existingAgentResults?: AgentResult[];
  retryFailedOnly?: boolean;
}

export function isJobRunning(projectId: string): boolean {
  return activeJobs.has(projectId);
}

export async function runResearchPipeline(options: OrchestrationOptions): Promise<ResearchBundle> {
  const { project } = options;
  if (activeJobs.has(project.projectId)) {
    throw new Error('A research workflow is already running for this project. Please wait for completion.');
  }

  activeJobs.add(project.projectId);
  const startTime = new Date().toISOString();
  const useGranite = ibmGraniteService.isConfigured();

  if (!useGranite && !options.allowDeterministicFallback) {
    activeJobs.delete(project.projectId);
    throw new Error(
      'IBM watsonx.ai (IBM Granite) credentials are not configured on the server. Configure WATSONX_* environment variables, enable local deterministic analysis, or explore Demo Mode.'
    );
  }

  logServerEvent('info', 'orchestration_started', {
    projectId: project.projectId,
    useGranite,
    runMode: options.retryFailedOnly ? 'retry_incomplete' : 'full_pipeline',
  });

  try {
    // Step 1: Collect & deduplicate sources
    const sources =
      options.collectLiveRss !== false
        ? await collectProjectSources({
            projectId: project.projectId,
            userId: project.userId,
            product: project.product,
            industry: project.industry,
            country: project.country,
            existingSources: options.sources,
          })
        : options.sources;

    const agentResults: AgentResult[] = [];
    const priorByType = new Map<AgentType, AgentResult>();
    for (const ar of options.existingAgentResults || []) {
      priorByType.set(ar.agentType, ar);
    }

    const executeStage = async <T>(
      agentType: AgentType,
      inputSummary: string,
      runner: () => Promise<T>
    ): Promise<{ result: AgentResult; output: T | null }> => {
      const existing = priorByType.get(agentType);
      if (options.retryFailedOnly && existing && existing.status === 'completed') {
        agentResults.push(existing);
        return { result: existing, output: existing.output as unknown as T };
      }

      const createdAt = new Date().toISOString();
      try {
        const output = await runner();
        const completedAt = new Date().toISOString();
        const record: AgentResult = {
          resultId: existing?.resultId || makeId('ar'),
          projectId: project.projectId,
          userId: project.userId,
          agentType,
          status: 'completed',
          inputSummary,
          output: output as unknown as Record<string, unknown>,
          createdAt,
          completedAt,
        };
        agentResults.push(record);
        return { result: record, output };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Agent execution error';
        logServerEvent('error', 'agent_stage_failed', {
          projectId: project.projectId,
          agentType,
          message,
        });
        const record: AgentResult = {
          resultId: existing?.resultId || makeId('ar'),
          projectId: project.projectId,
          userId: project.userId,
          agentType,
          status: 'failed',
          inputSummary,
          output: {},
          errorMessage: message,
          createdAt,
          completedAt: new Date().toISOString(),
        };
        agentResults.push(record);
        return { result: record, output: null };
      }
    };

    // Agent 1: Market Research
    const stage1 = await executeStage<MarketResearchOutput>(
      'market_research',
      `Topic: ${project.product} (${project.country}) across ${sources.length} source(s)`,
      () => runMarketResearchAgent({ project, sources, useGranite })
    );

    const marketResearchFallback: MarketResearchOutput = stage1.output || {
      marketOverview: `Market research stage failed (${stage1.result.errorMessage}).`,
      industrySummary: project.industry,
      marketCharacteristics: [],
      opportunities: [],
      challenges: [stage1.result.errorMessage || 'Market research stage failed.'],
      marketDrivers: [],
      missingInformation: ['Retry Market Research Agent.'],
      sourceReferences: [],
      analysisEngine: useGranite ? 'ibm_granite' : 'deterministic_local',
    };

    // Agent 2: Competitor Analysis
    const stage2 = await executeStage<CompetitorAnalysisOutput>(
      'competitor_analysis',
      `Competitors: ${project.competitorNames || 'Auto-discovered from sources'}`,
      () =>
        runCompetitorAnalysisAgent({
          project,
          sources,
          marketResearch: marketResearchFallback,
          useGranite,
        })
    );

    const competitorFallback: CompetitorAnalysisOutput = stage2.output || {
      competitors: [],
      competitiveOpportunities: [],
      comparisonSummary: `Competitor analysis stage failed (${stage2.result.errorMessage}).`,
      sourceReferences: [],
      analysisEngine: useGranite ? 'ibm_granite' : 'deterministic_local',
    };

    // Agent 3: Customer Sentiment
    const stage3 = await executeStage<CustomerSentimentOutput>(
      'customer_sentiment',
      `Analyzing ${options.extractedReviews?.length || 0} uploaded reviews and ${sources.length} sources`,
      () =>
        runCustomerSentimentAgent({
          project,
          sources,
          extractedReviews: options.extractedReviews || [],
          useGranite,
        })
    );

    const sentimentFallback: CustomerSentimentOutput = stage3.output || {
      distribution: { positive: 0, negative: 0, neutral: 0, totalAnalyzed: 0 },
      positiveThemes: [],
      negativeThemes: [],
      neutralThemes: [],
      painPoints: [],
      customerExpectations: [],
      evidenceSummary: `Sentiment analysis failed (${stage3.result.errorMessage}).`,
      feedbackItems: [],
      analysisEngine: useGranite ? 'ibm_granite' : 'deterministic_local',
    };

    // Agent 4: Trend Analysis
    const stage4 = await executeStage<TrendAnalysisOutput>(
      'trend_analysis',
      `Evaluating historical series (${options.uploadedSeries?.length || 0} CSV points) and market patterns`,
      () =>
        runTrendAnalysisAgent({
          project,
          sources,
          marketResearch: marketResearchFallback,
          sentiment: sentimentFallback,
          uploadedSeries: options.uploadedSeries || [],
          useGranite,
        })
    );

    const trendFallback: TrendAnalysisOutput = stage4.output || {
      historicalTrendAnalysis: `Trend analysis failed (${stage4.result.errorMessage}).`,
      trendDirection: 'uncertain',
      hasSufficientHistoricalData: false,
      historicalSeries: [],
      forecastAssumptions: [],
      confidenceExplanation: 'Trend analysis stage failed.',
      dataLimitations: stage4.result.errorMessage || 'Unavailable',
      potentialOpportunities: [],
      potentialRisks: [],
      trends: [],
      analysisEngine: useGranite ? 'ibm_granite' : 'deterministic_local',
    };

    // Agent 5: Report Generator
    const stage5 = await executeStage<ReportContent>(
      'report_generator',
      'Synthesizing Agents 1–4 outputs into structured report',
      () =>
        runReportGeneratorAgent({
          project,
          sources,
          marketResearch: marketResearchFallback,
          competitors: competitorFallback,
          sentiment: sentimentFallback,
          trends: trendFallback,
          useGranite,
        })
    );

    const anyFailed = agentResults.some((a) => a.status === 'failed');
    const nowIso = new Date().toISOString();

    const updatedProject: ResearchProject = {
      ...project,
      status: anyFailed ? 'failed' : 'completed',
      dataMode: 'live_granite',
      updatedAt: nowIso,
    };

    const competitors: CompetitorRecord[] = competitorFallback.competitors.map((c) => ({
      competitorId: makeId('comp'),
      projectId: project.projectId,
      userId: project.userId,
      name: c.name,
      category: c.category,
      productInformation: c.productInformation,
      features: c.features,
      publishedPricing: c.publishedPricing,
      positioning: c.positioning,
      strengths: c.strengths,
      weaknesses: c.weaknesses,
      sourceReferences: c.sourceReferences,
      createdAt: nowIso,
    }));

    const feedback: CustomerFeedback[] = sentimentFallback.feedbackItems.map((fb) => ({
      feedbackId: makeId('fb'),
      projectId: project.projectId,
      userId: project.userId,
      reviewText: fb.reviewText,
      sentiment: fb.sentiment,
      themes: fb.themes,
      sourceReference: fb.sourceReference,
      createdAt: nowIso,
    }));

    const trends: MarketTrend[] = trendFallback.trends.map((tr) => ({
      trendId: makeId('tr'),
      projectId: project.projectId,
      userId: project.userId,
      trendName: tr.trendName,
      trendDirection: tr.trendDirection,
      observations: tr.observations,
      forecast: tr.forecast,
      assumptions: tr.assumptions,
      confidenceExplanation: tr.confidenceExplanation,
      createdAt: nowIso,
    }));

    const reports: ResearchReport[] = stage5.output
      ? [
          {
            reportId: makeId('rep'),
            projectId: project.projectId,
            userId: project.userId,
            reportTitle: `${project.title} — Research Report`,
            reportContent: stage5.output,
            createdAt: nowIso,
          },
        ]
      : [];

    const alerts = generateEvidenceAlerts({
      project: updatedProject,
      sources,
      competitors: competitorFallback,
      sentiment: sentimentFallback,
      trends: trendFallback,
    });

    logServerEvent('info', 'orchestration_finished', {
      projectId: project.projectId,
      status: updatedProject.status,
      startedAt: startTime,
      completedAt: nowIso,
    });

    return {
      project: updatedProject,
      sources,
      agentResults,
      competitors,
      feedback,
      trends,
      reports,
      alerts,
    };
  } finally {
    activeJobs.delete(project.projectId);
  }
}
