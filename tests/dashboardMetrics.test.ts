import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOverviewMetrics,
  extractMarketResearchOutput,
  extractReportContent,
  extractSentimentOutput,
  extractTrendOutput,
  filterProjectsByQuery,
} from '../src/utils/dashboardMetrics';
import { createDemoElectricScooterBundle } from '../server/services/demoDataService';

test('computeOverviewMetrics computes accurate counts from demo bundle', () => {
  const demo = createDemoElectricScooterBundle('user_1');
  const metrics = computeOverviewMetrics([demo.project], demo, demo.alerts);

  assert.equal(metrics.completedProjectsCount, 1);
  assert.equal(metrics.totalProjectsCount, 1);
  assert.equal(metrics.analyzedSourcesCount, 4);
  assert.equal(metrics.competitorsTrackedCount, 4);
  assert.equal(metrics.positiveSentimentPct, 52);
  assert.equal(metrics.unreadAlertsCount, 2);
});

test('extractors return structured outputs from completed agents', () => {
  const demo = createDemoElectricScooterBundle('user_1');
  assert.ok(extractMarketResearchOutput(demo)?.marketOverview.includes('electric two-wheelers'));
  assert.equal(extractSentimentOutput(demo)?.distribution.totalAnalyzed, 120);
  assert.equal(extractTrendOutput(demo)?.hasSufficientHistoricalData, true);
  assert.ok(extractReportContent(demo)?.recommendations.length);
});

test('filterProjectsByQuery filters by title, country, or industry case-insensitively', () => {
  const demo = createDemoElectricScooterBundle('user_1');
  const second = {
    ...demo.project,
    projectId: 'proj_2',
    title: 'Solar Microgrid Study',
    product: 'Solar Microgrids',
    industry: 'Clean Energy',
    country: 'Kenya',
  };

  assert.equal(filterProjectsByQuery([demo.project, second], 'kenya').length, 1);
  assert.equal(filterProjectsByQuery([demo.project, second], 'scooter').length, 1);
  assert.equal(filterProjectsByQuery([demo.project, second], '').length, 2);
});
