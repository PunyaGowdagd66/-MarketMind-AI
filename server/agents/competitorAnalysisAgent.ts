import type {
  CompetitorAnalysisOutput,
  MarketResearchOutput,
  ResearchProject,
  ResearchSource,
} from '../../src/types/marketmind';
import { ibmGraniteService } from '../services/ibmGraniteService';

export interface CompetitorAnalysisInput {
  project: ResearchProject;
  sources: ResearchSource[];
  marketResearch: MarketResearchOutput;
  useGranite: boolean;
}

function isValidCompetitorOutput(val: unknown): val is Omit<CompetitorAnalysisOutput, 'analysisEngine'> {
  if (!val || typeof val !== 'object') return false;
  const obj = val as Record<string, unknown>;
  return Array.isArray(obj.competitors) && typeof obj.comparisonSummary === 'string';
}

export async function runCompetitorAnalysisAgent(input: CompetitorAnalysisInput): Promise<CompetitorAnalysisOutput> {
  const userCompetitors = (input.project.competitorNames || '')
    .split(',')
    .map((c) => c.trim())
    .filter((c) => c.length > 0);

  const availableSources = input.sources.filter((s) => s.verificationStatus !== 'unavailable');
  const sourceContext = availableSources
    .slice(0, 10)
    .map((s, idx) => `[${idx + 1}] ${s.sourceName}: ${s.contentSummary.slice(0, 500)}`)
    .join('\n');

  if (input.useGranite && ibmGraniteService.isConfigured()) {
    const prompt = `You are Agent 2 (Competitor Analysis Agent) in MarketMind AI.
Identify and compare competitors based ONLY on the user-provided competitor names and collected sources.
CRITICAL RULE: Do NOT fabricate prices, specs, or market share numbers. If published pricing is not explicitly present in the sources, set "publishedPricing" to "Not published in provided sources".

Product: ${input.project.product}
Industry: ${input.project.industry}
Country: ${input.project.country}
User-specified competitors: ${userCompetitors.join(', ') || 'None specified'}
Market context: ${input.marketResearch.marketOverview}

Collected Sources:
${sourceContext || 'No external or uploaded sources available.'}

Return STRICT JSON:
{
  "competitors": [
    {
      "name": "string",
      "category": "string",
      "productInformation": "string",
      "features": ["string"],
      "publishedPricing": "string",
      "positioning": "string",
      "strengths": ["string"],
      "weaknesses": ["string"],
      "sourceReferences": ["string"]
    }
  ],
  "competitiveOpportunities": ["string"],
  "comparisonSummary": "string",
  "sourceReferences": ["string"]
}`;

    const parsed = await ibmGraniteService.generateJson(
      { prompt, maxNewTokens: 1600, temperature: 0.2 },
      isValidCompetitorOutput
    );

    const sanitizedCompetitors = parsed.competitors.slice(0, 10).map((c) => ({
      name: String(c.name || 'Unnamed Competitor').slice(0, 140),
      category: String(c.category || input.project.industry).slice(0, 120),
      productInformation: String(c.productInformation || 'Information limited in provided sources.').slice(0, 1800),
      features: Array.isArray(c.features) ? c.features.map((f) => String(f).slice(0, 180)).slice(0, 10) : [],
      publishedPricing: String(c.publishedPricing || 'Not published in provided sources').slice(0, 180),
      positioning: String(c.positioning || 'Positioning not explicitly stated in sources').slice(0, 350),
      strengths: Array.isArray(c.strengths) ? c.strengths.map((s) => String(s)).slice(0, 5) : [],
      weaknesses: Array.isArray(c.weaknesses) ? c.weaknesses.map((w) => String(w)).slice(0, 5) : [],
      sourceReferences: Array.isArray(c.sourceReferences) && c.sourceReferences.length > 0
        ? c.sourceReferences.map((r) => String(r).slice(0, 200)).slice(0, 6)
        : availableSources.slice(0, 2).map((s) => s.sourceName),
    }));

    return {
      competitors: sanitizedCompetitors,
      competitiveOpportunities: Array.isArray(parsed.competitiveOpportunities)
        ? parsed.competitiveOpportunities.slice(0, 8)
        : [],
      comparisonSummary: parsed.comparisonSummary,
      sourceReferences: availableSources.map((s) => s.sourceName),
      analysisEngine: 'ibm_granite',
    };
  }

  // Deterministic fallback: only list competitors explicitly entered by user or found by exact mention in sources
  const competitors = userCompetitors.map((name) => {
    const matchingSources = availableSources.filter(
      (s) =>
        s.contentSummary.toLowerCase().includes(name.toLowerCase()) ||
        s.sourceName.toLowerCase().includes(name.toLowerCase())
    );
    return {
      name,
      category: input.project.industry,
      productInformation:
        matchingSources.length > 0
          ? `Mentioned in ${matchingSources.length} collected source(s): ${matchingSources[0].contentSummary.slice(0, 240)}`
          : 'Added from user competitor list. Upload product sheets or configure IBM Granite for automated feature comparison.',
      features: matchingSources.length > 0 ? ['Referenced in collected source'] : ['Pending verified feature data'],
      publishedPricing: 'Not published in provided sources',
      positioning: `Tracked competitor in ${input.project.country} ${input.project.industry}`,
      strengths: [],
      weaknesses: [],
      sourceReferences:
        matchingSources.length > 0
          ? matchingSources.map((s) => s.sourceName)
          : ['User-supplied competitor list'],
    };
  });

  return {
    competitors,
    competitiveOpportunities:
      competitors.length > 0
        ? [`Compare feature-to-price gaps across ${competitors.map((c) => c.name).join(', ')} once verified pricing sources are uploaded.`]
        : ['Add competitor names or upload a competitor comparison CSV to populate structured comparison tables.'],
    comparisonSummary:
      competitors.length > 0
        ? `Tracked ${competitors.length} user-specified competitor(s) (${competitors.map((c) => c.name).join(', ')}). Pricing and deep positioning require published pricing sources or IBM Granite inference.`
        : 'No competitor names were provided and no competitor table was extracted from uploaded sources.',
    sourceReferences: availableSources.map((s) => s.sourceName),
    analysisEngine: 'deterministic_local',
  };
}
