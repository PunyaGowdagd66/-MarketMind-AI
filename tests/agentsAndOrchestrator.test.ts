import test from 'node:test';
import assert from 'node:assert/strict';
import { runCompetitorAnalysisAgent } from '../server/agents/competitorAnalysisAgent';
import { runCustomerSentimentAgent } from '../server/agents/customerSentimentAgent';
import { runMarketResearchAgent } from '../server/agents/marketResearchAgent';
import { runTrendAnalysisAgent } from '../server/agents/trendAnalysisAgent';
import { runResearchPipeline } from '../server/orchestration/researchOrchestrator';
import { createDemoElectricScooterBundle } from '../server/services/demoDataService';
import { validateUploadedFile } from '../server/services/documentParserService';
import { parseJsonFromModelOutput } from '../server/services/ibmGraniteService';
import { generateResearchCsv, generateResearchPdfBuffer } from '../server/services/reportExportService';
import { parseRssItems } from '../server/services/sourceCollectionService';
import { isSafePublicHttpUrl } from '../server/utils/validation';

test('parseJsonFromModelOutput strips markdown fences and extracts JSON object', () => {
  const raw = 'Here is the analysis:\n```json\n{"marketOverview": "Growing", "opportunities": ["EV"]}\n```';
  const parsed = parseJsonFromModelOutput(raw) as { marketOverview: string };
  assert.equal(parsed.marketOverview, 'Growing');
});

test('isSafePublicHttpUrl blocks SSRF private/loopback targets and non-http schemes', () => {
  assert.equal(isSafePublicHttpUrl('https://example.com/report'), true);
  assert.equal(isSafePublicHttpUrl('http://127.0.0.1:3000/api/health'), false);
  assert.equal(isSafePublicHttpUrl('http://localhost:8080'), false);
  assert.equal(isSafePublicHttpUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isSafePublicHttpUrl('http://10.0.0.5/internal'), false);
  assert.equal(isSafePublicHttpUrl('javascript:alert(1)'), false);
});

test('validateUploadedFile rejects oversized or unsupported file extensions', () => {
  assert.equal(
    validateUploadedFile({ originalname: 'reviews.csv', mimetype: 'text/csv', size: 1024 }),
    null
  );
  assert.ok(
    validateUploadedFile({ originalname: 'malware.exe', mimetype: 'application/x-msdownload', size: 1024 })
  );
  assert.ok(
    validateUploadedFile({ originalname: 'huge.pdf', mimetype: 'application/pdf', size: 20 * 1024 * 1024 })
  );
});

test('parseRssItems extracts title, link, and description from RSS XML', () => {
  const xml = `<rss><channel><item><title>India EV Sales Rise</title><link>https://example.org/ev</link><pubDate>Mon, 01 Dec 2026 10:00:00 GMT</pubDate><description>Urban demand expands.</description></item></channel></rss>`;
  const items = parseRssItems(xml, 5);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'India EV Sales Rise');
  assert.equal(items[0].link, 'https://example.org/ev');
});

test('Trend Analysis Agent refuses numeric forecasting when fewer than 4 historical points exist', async () => {
  const demo = createDemoElectricScooterBundle('u1');
  const mr = await runMarketResearchAgent({ project: demo.project, sources: demo.sources, useGranite: false });
  const sent = await runCustomerSentimentAgent({
    project: demo.project,
    sources: demo.sources,
    extractedReviews: ['Great daily ride, smooth torque'],
    useGranite: false,
  });
  const trendInsufficient = await runTrendAnalysisAgent({
    project: demo.project,
    sources: [],
    marketResearch: mr,
    sentiment: sent,
    uploadedSeries: [{ period: '2025 Q1', actualValue: 100 }],
    useGranite: false,
  });

  assert.equal(trendInsufficient.hasSufficientHistoricalData, false);
  assert.equal(trendInsufficient.historicalSeries.length, 0);
  assert.ok(trendInsufficient.dataLimitations.includes('Insufficient historical time-series data'));
});

test('5-agent orchestrator produces complete structured bundle and PDF/CSV exports', async () => {
  const demo = createDemoElectricScooterBundle('test_uid');
  const result = await runResearchPipeline({
    project: { ...demo.project, projectId: 'proj_test_1', status: 'running' },
    sources: demo.sources.slice(0, 2),
    extractedReviews: [
      'Love the low running cost and smooth quiet acceleration.',
      'Service center delay was frustrating for 10 days.',
    ],
    uploadedSeries: [
      { period: '2025 Q1', actualValue: 100, unit: 'Units' },
      { period: '2025 Q2', actualValue: 120, unit: 'Units' },
      { period: '2025 Q3', actualValue: 135, unit: 'Units' },
      { period: '2025 Q4', actualValue: 155, unit: 'Units' },
    ],
    collectLiveRss: false,
    allowDeterministicFallback: true,
  });

  assert.equal(result.project.status, 'completed');
  assert.equal(result.agentResults.length, 5);
  assert.ok(result.competitors.length >= 1);
  assert.equal(result.feedback.length, 2);
  assert.ok(result.reports.length === 1);

  const csv = generateResearchCsv(result);
  assert.ok(csv.includes('COMPETITOR COMPARISON'));

  const pdfBuffer = await generateResearchPdfBuffer(result, result.reports[0]);
  assert.ok(pdfBuffer.subarray(0, 5).toString('utf8') === '%PDF-');
});

test('Competitor Analysis Agent never fabricates prices when unknown', async () => {
  const demo = createDemoElectricScooterBundle('u1');
  const mr = await runMarketResearchAgent({ project: demo.project, sources: [], useGranite: false });
  const comp = await runCompetitorAnalysisAgent({
    project: { ...demo.project, competitorNames: 'Ather Energy' },
    sources: [],
    marketResearch: mr,
    useGranite: false,
  });
  assert.equal(comp.competitors[0].publishedPricing, 'Not published in provided sources');
});
