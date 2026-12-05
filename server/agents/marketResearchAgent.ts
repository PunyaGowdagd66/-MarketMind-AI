import type { MarketResearchOutput, ResearchProject, ResearchSource } from '../../src/types/marketmind';
import { ibmGraniteService } from '../services/ibmGraniteService';

export interface MarketResearchInput {
  project: ResearchProject;
  sources: ResearchSource[];
  useGranite: boolean;
}

function isValidMarketResearchOutput(val: unknown): val is Omit<MarketResearchOutput, 'analysisEngine'> {
  if (!val || typeof val !== 'object') return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.marketOverview === 'string' &&
    typeof obj.industrySummary === 'string' &&
    Array.isArray(obj.opportunities) &&
    Array.isArray(obj.challenges) &&
    Array.isArray(obj.marketDrivers)
  );
}

export async function runMarketResearchAgent(input: MarketResearchInput): Promise<MarketResearchOutput> {
  const availableSources = input.sources.filter((s) => s.verificationStatus !== 'unavailable');
  const unavailableSources = input.sources.filter((s) => s.verificationStatus === 'unavailable');

  const sourceContext = availableSources
    .slice(0, 12)
    .map((s, idx) => `[${idx + 1}] ${s.sourceName} (${s.sourceType}, ${s.retrievedAt}): ${s.contentSummary.slice(0, 600)}`)
    .join('\n');

  if (input.useGranite && ibmGraniteService.isConfigured()) {
    const prompt = `You are Agent 1 (Market Research Agent) in MarketMind AI.
Analyze ONLY the provided project brief and collected sources. Do NOT invent statistics, fake citations, or unverified numbers. If information is missing from the sources, list it explicitly in missingInformation.

Project Title: ${input.project.title}
Product/Idea: ${input.project.product}
Industry: ${input.project.industry}
Target Country: ${input.project.country}
Target Audience: ${input.project.targetAudience}
Research Objective: ${input.project.objective}
Additional Instructions: ${input.project.instructions || 'None'}

Collected Sources (${availableSources.length} available, ${unavailableSources.length} unavailable):
${sourceContext || 'No external or uploaded sources were available.'}

Return STRICT JSON with this exact schema:
{
  "marketOverview": "string",
  "industrySummary": "string",
  "marketCharacteristics": ["string"],
  "opportunities": ["string"],
  "challenges": ["string"],
  "marketDrivers": ["string"],
  "missingInformation": ["string"],
  "sourceReferences": ["string"]
}`;

    const parsed = await ibmGraniteService.generateJson(
      { prompt, maxNewTokens: 1500, temperature: 0.2 },
      isValidMarketResearchOutput
    );

    return {
      marketOverview: parsed.marketOverview,
      industrySummary: parsed.industrySummary,
      marketCharacteristics: Array.isArray(parsed.marketCharacteristics) ? parsed.marketCharacteristics.slice(0, 8) : [],
      opportunities: parsed.opportunities.slice(0, 8),
      challenges: parsed.challenges.slice(0, 8),
      marketDrivers: parsed.marketDrivers.slice(0, 8),
      missingInformation: Array.isArray(parsed.missingInformation) ? parsed.missingInformation.slice(0, 8) : [],
      sourceReferences: availableSources.map((s) => s.sourceName),
      analysisEngine: 'ibm_granite',
    };
  }

  // Transparent deterministic synthesis when IBM Granite is not configured
  const sourceSnippets = availableSources
    .slice(0, 4)
    .map((s) => `${s.sourceName}: ${s.contentSummary.slice(0, 180)}`)
    .join(' | ');

  return {
    marketOverview:
      availableSources.length > 0
        ? `Deterministic source synthesis for ${input.project.product} in ${input.project.country} (${input.project.industry}), targeting ${input.project.targetAudience}. Based on ${availableSources.length} retrieved/uploaded source(s): ${sourceSnippets}`
        : `Initial research brief prepared for ${input.project.product} in ${input.project.country} (${input.project.industry}). No external sources were reachable or uploaded yet.`,
    industrySummary: `Focus area: ${input.project.industry} targeting ${input.project.targetAudience} in ${input.project.country}. Objective: ${input.project.objective}`,
    marketCharacteristics: [
      `Target customer segment: ${input.project.targetAudience}`,
      `Geographic scope: ${input.project.country}`,
      `Collected active sources: ${availableSources.length} (${unavailableSources.length} unavailable)`,
    ],
    opportunities: [
      `Address unmet needs reported in ${availableSources.length} collected source(s) for ${input.project.targetAudience}.`,
      `Evaluate positioning differentiation in ${input.project.country} ${input.project.industry}.`,
    ],
    challenges: [
      'IBM Granite (watsonx.ai) credentials are not configured yet; deep AI semantic synthesis is paused.',
      ...(unavailableSources.length > 0
        ? [`${unavailableSources.length} external source feed(s) could not be reached during retrieval.`]
        : []),
    ],
    marketDrivers: [
      `Alignment with ${input.project.targetAudience} needs in ${input.project.country}.`,
    ],
    missingInformation: [
      'IBM Granite model inference (configure WATSONX_* secrets on the server for full Granite analysis).',
      ...(availableSources.length === 0 ? ['Primary industry reports, CSV datasets, or news feeds for this market.'] : []),
    ],
    sourceReferences: availableSources.map((s) => s.sourceName),
    analysisEngine: 'deterministic_local',
  };
}
