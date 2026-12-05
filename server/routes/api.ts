import express from 'express';
import multer from 'multer';
import type {
  AgentType,
  ResearchBundle,
  ResearchProject,
  ResearchReport,
  ResearchSource,
  TrendPoint,
} from '../../src/types/marketmind';
import { projectStore } from '../database/projectStore';
import { isFirebaseServerConfigured, requireFirebaseAuth, type AuthenticatedRequest } from '../middleware/authMiddleware';
import { isJobRunning, runResearchPipeline } from '../orchestration/researchOrchestrator';
import { MAX_UPLOAD_BYTES, parseUploadedDocument, validateUploadedFile } from '../services/documentParserService';
import { ibmGraniteService } from '../services/ibmGraniteService';
import { generateResearchCsv, generateResearchPdfBuffer } from '../services/reportExportService';
import { fetchPublicUrlSource, fetchRssFeedSources } from '../services/sourceCollectionService';
import { isSafePublicHttpUrl, isValidEntityId, logServerEvent, makeId, sanitizeText } from '../utils/validation';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
});

export function createApiRouter(): express.Router {
  const router = express.Router();

  // --- SYSTEM ENDPOINTS ---
  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'MarketMind AI Backend',
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/status', (_req, res) => {
    const granite = ibmGraniteService.getConfigurationStatus();
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      ibmGranite: granite,
      newsApiConfigured: Boolean(process.env.NEWS_API_KEY?.trim()),
      firebaseConfigured: isFirebaseServerConfigured(),
    });
  });

  router.post('/status/test-granite', requireFirebaseAuth, async (_req: AuthenticatedRequest, res) => {
    const granite = await ibmGraniteService.testConnection();
    res.json({ ibmGranite: granite });
  });

  // --- DEMO MODE ENDPOINTS (Read-Only Illustrative Sample Data) ---
  router.get('/demo/bundle', (_req, res) => {
    const demo = projectStore.getDemoBundle();
    res.json(demo);
  });

  router.get('/demo/export', async (req, res) => {
    const format = req.query.format === 'csv' ? 'csv' : 'pdf';
    const demo = projectStore.getDemoBundle();
    try {
      if (format === 'csv') {
        const csv = generateResearchCsv(demo);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="marketmind-demo-escooter-india.csv"');
        res.send(csv);
        return;
      }
      const pdf = await generateResearchPdfBuffer(demo, demo.reports[0]);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="marketmind-demo-escooter-india.pdf"');
      res.send(pdf);
    } catch (error) {
      logServerEvent('error', 'demo_export_failed', { error: error instanceof Error ? error.message : 'unknown' });
      res.status(500).json({ error: 'Failed to generate demo export.' });
    }
  });

  // --- AUTHENTICATED MULTIMODAL SOURCE UPLOAD ---
  router.post('/sources/upload', requireFirebaseAuth, upload.single('file'), async (req: AuthenticatedRequest, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded. Attach a PDF, CSV, TXT, or image file under field "file".' });
      return;
    }

    const validationError = validateUploadedFile(file);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    try {
      const notes = sanitizeText(req.body?.notes, 1500);
      const parsed = await parseUploadedDocument(file, notes);
      res.json({ source: parsed });
    } catch (error) {
      res.status(422).json({
        error: error instanceof Error ? error.message : 'Unable to extract content from uploaded file.',
      });
    }
  });

  // --- AUTHENTICATED RESEARCH PROJECT ROUTES ---
  router.post('/research', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.uid;
    const title = sanitizeText(req.body?.title, 180);
    const product = sanitizeText(req.body?.product, 200);
    const industry = sanitizeText(req.body?.industry, 140);
    const country = sanitizeText(req.body?.country, 120);
    const targetAudience = sanitizeText(req.body?.targetAudience, 200);
    const objective = sanitizeText(req.body?.objective, 2000);
    const competitorNames = sanitizeText(req.body?.competitorNames, 500);
    const instructions = sanitizeText(req.body?.instructions, 2000);

    if (title.length < 2 || product.length < 2 || industry.length < 2 || country.length < 2 || targetAudience.length < 2 || objective.length < 5) {
      res.status(400).json({
        error: 'Validation failed: title, product, industry, country, targetAudience, and objective are required.',
      });
      return;
    }

    const now = new Date().toISOString();
    const requestedId = isValidEntityId(req.body?.projectId) ? req.body.projectId : makeId('proj');

    const project: ResearchProject = {
      projectId: requestedId,
      userId,
      title,
      product,
      industry,
      country,
      targetAudience,
      objective,
      ...(competitorNames ? { competitorNames } : {}),
      ...(instructions ? { instructions } : {}),
      status: 'draft',
      dataMode: 'live_granite',
      createdAt: now,
      updatedAt: now,
    };

    const bundle = projectStore.upsertProject(project);
    res.status(201).json(bundle.project);
  });

  router.get('/research', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.uid;
    const projects = projectStore.listProjectsForUser(userId);
    res.json({ projects });
  });

  router.get('/research/:id', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.uid;
    const id = req.params.id;
    if (!isValidEntityId(id)) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }
    const bundle = projectStore.getBundleForUser(id, userId);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    res.json(bundle);
  });

  router.delete('/research/:id', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.uid;
    const id = req.params.id;
    if (!isValidEntityId(id)) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }
    const deleted = projectStore.deleteProject(id, userId);
    if (!deleted) {
      res.status(404).json({ error: 'Research project not found or unauthorized.' });
      return;
    }
    res.json({ deleted: true, projectId: id });
  });

  // Execute 5-Agent Research Pipeline
  router.post('/research/:id/run', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.uid;
    const id = req.params.id;
    if (!isValidEntityId(id)) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    if (isJobRunning(id)) {
      res.status(409).json({ error: 'Research pipeline is already running for this project.' });
      return;
    }

    let bundle = projectStore.getBundleForUser(id, userId);

    // Allow hydrating project brief from authenticated request body if server cache restarted
    if (!bundle && req.body?.project) {
      const p = req.body.project as Partial<ResearchProject>;
      const hydrated: ResearchProject = {
        projectId: id,
        userId,
        title: sanitizeText(p.title, 180) || 'Untitled Research',
        product: sanitizeText(p.product, 200) || 'Product',
        industry: sanitizeText(p.industry, 140) || 'Industry',
        country: sanitizeText(p.country, 120) || 'Global',
        targetAudience: sanitizeText(p.targetAudience, 200) || 'General consumers',
        objective: sanitizeText(p.objective, 2000) || 'Analyze market opportunity and sentiment',
        competitorNames: sanitizeText(p.competitorNames, 500) || undefined,
        instructions: sanitizeText(p.instructions, 2000) || undefined,
        status: 'draft',
        dataMode: 'live_granite',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      bundle = projectStore.upsertProject(hydrated);
    }

    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }

    const uploadedSourcesInput = Array.isArray(req.body?.uploadedSources) ? req.body.uploadedSources : [];
    const nowIso = new Date().toISOString();
    const mappedUploads: ResearchSource[] = [];
    const extractedReviews: string[] = [];
    const uploadedSeries: TrendPoint[] = [];

    for (const item of uploadedSourcesInput) {
      if (!item || typeof item !== 'object') continue;
      const srcName = sanitizeText(item.sourceName, 200);
      const summary = sanitizeText(item.contentSummary, 7500);
      if (!srcName || !summary) continue;

      mappedUploads.push({
        sourceId: makeId('src'),
        projectId: id,
        userId,
        sourceName: srcName,
        sourceURL: item.sourceURL && isSafePublicHttpUrl(item.sourceURL) ? item.sourceURL : undefined,
        sourceType: item.sourceType || 'industry_report',
        publicationDate: sanitizeText(item.publicationDate, 48) || nowIso.slice(0, 10),
        retrievedAt: nowIso,
        contentSummary: summary,
        verificationStatus: 'user_provided',
        createdAt: nowIso,
      });

      if (Array.isArray(item.extractedReviews)) {
        for (const r of item.extractedReviews.slice(0, 60)) {
          if (typeof r === 'string' && r.trim()) extractedReviews.push(r.trim());
        }
      }
      if (Array.isArray(item.extractedSeries)) {
        for (const pt of item.extractedSeries.slice(0, 30)) {
          if (pt && typeof pt.period === 'string' && typeof pt.actualValue === 'number') {
            uploadedSeries.push(pt);
          }
        }
      }
    }

    const combinedSources = [...bundle.sources, ...mappedUploads];
    const allowDeterministicFallback = req.body?.allowDeterministicFallback !== false;

    try {
      const completedBundle = await runResearchPipeline({
        project: { ...bundle.project, status: 'running' },
        sources: combinedSources,
        extractedReviews,
        uploadedSeries,
        collectLiveRss: req.body?.collectLiveRss !== false,
        allowDeterministicFallback,
      });
      projectStore.saveBundle(completedBundle);
      res.json(completedBundle);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Research orchestration failed.',
      });
    }
  });

  // Retry failed agent stages
  router.post('/research/:id/retry', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.uid;
    const id = req.params.id;
    if (!isValidEntityId(id)) {
      res.status(400).json({ error: 'Invalid project ID.' });
      return;
    }

    let bundle = projectStore.getBundleForUser(id, userId);
    if (!bundle && req.body?.bundle?.project && req.body.bundle.project.projectId === id) {
      const incomingBundle = req.body.bundle as ResearchBundle;
      bundle = {
        ...incomingBundle,
        project: { ...incomingBundle.project, userId },
      };
      projectStore.saveBundle(bundle);
    }
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }

    try {
      const updated = await runResearchPipeline({
        project: { ...bundle.project, status: 'running' },
        sources: bundle.sources,
        existingAgentResults: bundle.agentResults,
        retryFailedOnly: true,
        collectLiveRss: false,
        allowDeterministicFallback: req.body?.allowDeterministicFallback !== false,
      });
      projectStore.saveBundle(updated);
      res.json(updated);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Retry failed.',
      });
    }
  });

  // --- AGENT ROUTES ---
  router.get('/research/:id/agents', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    res.json({ agentResults: bundle.agentResults });
  });

  router.get('/research/:id/agents/:agentType', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    const agent = bundle.agentResults.find((a) => a.agentType === (req.params.agentType as AgentType));
    if (!agent) {
      res.status(404).json({ error: 'Agent result not found.' });
      return;
    }
    res.json(agent);
  });

  // --- SOURCE ROUTES ---
  router.get('/research/:id/sources', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    res.json({ sources: bundle.sources });
  });

  router.post('/research/:id/sources', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const userId = req.user!.uid;
    const projectId = req.params.id;
    const bundle = projectStore.getBundleForUser(projectId, userId);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }

    const mode = req.body?.mode || 'manual';
    const now = new Date().toISOString();

    try {
      if (mode === 'url' && typeof req.body?.url === 'string') {
        const fetched = await fetchPublicUrlSource(req.body.url.trim());
        const source: ResearchSource = {
          sourceId: makeId('src'),
          projectId,
          userId,
          sourceName: fetched.sourceName,
          sourceURL: fetched.sourceURL,
          sourceType: fetched.sourceType,
          publicationDate: fetched.publicationDate,
          retrievedAt: fetched.retrievedAt,
          contentSummary: fetched.contentSummary,
          verificationStatus: fetched.verificationStatus,
          createdAt: now,
        };
        projectStore.addSource(projectId, userId, source);
        res.status(201).json(source);
        return;
      }

      if (mode === 'rss' && typeof req.body?.url === 'string') {
        const items = await fetchRssFeedSources(req.body.url.trim(), sanitizeText(req.body?.sourceName, 120) || 'Custom RSS Feed');
        const created: ResearchSource[] = items.map((item) => ({
          sourceId: makeId('src'),
          projectId,
          userId,
          sourceName: item.sourceName,
          sourceURL: item.sourceURL,
          sourceType: 'rss',
          publicationDate: item.publicationDate,
          retrievedAt: item.retrievedAt,
          contentSummary: item.contentSummary,
          verificationStatus: item.verificationStatus,
          createdAt: now,
        }));
        for (const s of created) projectStore.addSource(projectId, userId, s);
        res.status(201).json({ sources: created });
        return;
      }

      const sourceName = sanitizeText(req.body?.sourceName, 200);
      const contentSummary = sanitizeText(req.body?.contentSummary, 7500);
      if (!sourceName || !contentSummary) {
        res.status(400).json({ error: 'sourceName and contentSummary are required.' });
        return;
      }

      const source: ResearchSource = {
        sourceId: makeId('src'),
        projectId,
        userId,
        sourceName,
        sourceURL: req.body?.sourceURL && isSafePublicHttpUrl(req.body.sourceURL) ? req.body.sourceURL : undefined,
        sourceType: req.body?.sourceType || 'customer_review',
        publicationDate: sanitizeText(req.body?.publicationDate, 48) || now.slice(0, 10),
        retrievedAt: now,
        contentSummary,
        verificationStatus: 'user_provided',
        createdAt: now,
      };
      projectStore.addSource(projectId, userId, source);
      res.status(201).json(source);
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Failed to add source.' });
    }
  });

  // --- ANALYSIS VIEW ROUTES ---
  router.get('/research/:id/overview', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    const agent = bundle.agentResults.find((a) => a.agentType === 'market_research');
    res.json({ project: bundle.project, overview: agent?.output || null, sources: bundle.sources });
  });

  router.get('/research/:id/competitors', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    const agent = bundle.agentResults.find((a) => a.agentType === 'competitor_analysis');
    res.json({ competitors: bundle.competitors, agentOutput: agent?.output || null });
  });

  router.get('/research/:id/sentiment', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    const agent = bundle.agentResults.find((a) => a.agentType === 'customer_sentiment');
    res.json({ feedback: bundle.feedback, agentOutput: agent?.output || null });
  });

  router.get('/research/:id/trends', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    const agent = bundle.agentResults.find((a) => a.agentType === 'trend_analysis');
    res.json({ trends: bundle.trends, agentOutput: agent?.output || null });
  });

  router.get('/research/:id/insights', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    const agent = bundle.agentResults.find((a) => a.agentType === 'report_generator');
    res.json({ report: bundle.reports[0] || null, agentOutput: agent?.output || null });
  });

  // --- REPORTS ROUTES ---
  router.post('/research/:id/reports', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const userId = req.user!.uid;
    const bundle = projectStore.getBundleForUser(req.params.id, userId);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    const reportAgent = bundle.agentResults.find((a) => a.agentType === 'report_generator');
    if (!reportAgent || !reportAgent.output) {
      res.status(400).json({ error: 'Run the research agents before generating a report.' });
      return;
    }

    const report: ResearchReport = {
      reportId: makeId('rep'),
      projectId: bundle.project.projectId,
      userId,
      reportTitle: sanitizeText(req.body?.reportTitle, 200) || `${bundle.project.title} — Executive Report`,
      reportContent: reportAgent.output as unknown as ResearchReport['reportContent'],
      createdAt: new Date().toISOString(),
    };
    bundle.reports = [report, ...bundle.reports];
    projectStore.saveBundle(bundle);
    res.status(201).json(report);
  });

  router.get('/research/:id/reports', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const bundle = projectStore.getBundleForUser(req.params.id, req.user!.uid);
    if (!bundle) {
      res.status(404).json({ error: 'Research project not found.' });
      return;
    }
    res.json({ reports: bundle.reports });
  });

  router.get('/reports/:reportId/download', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const format = req.query.format === 'csv' ? 'csv' : 'pdf';
    const found = projectStore.findReportForUser(req.params.reportId, req.user!.uid);
    if (!found) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }

    try {
      const slug = found.bundle.project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
      if (format === 'csv') {
        const csv = generateResearchCsv(found.bundle);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${slug || 'report'}.csv"`);
        res.send(csv);
        return;
      }
      const pdf = await generateResearchPdfBuffer(found.bundle, found.report);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${slug || 'report'}.pdf"`);
      res.send(pdf);
    } catch (error) {
      res.status(500).json({ error: 'Failed to generate downloadable report.' });
    }
  });

  // Export route accepting an authenticated user's Firestore-loaded ResearchBundle
  router.post('/reports/export', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
    const bundle = req.body?.bundle as ResearchBundle | undefined;
    const format = req.body?.format === 'csv' ? 'csv' : 'pdf';
    if (!bundle || !bundle.project) {
      res.status(400).json({ error: 'Valid research bundle is required for export.' });
      return;
    }
    if (bundle.project.dataMode !== 'demo_sample' && bundle.project.userId !== req.user!.uid) {
      res.status(403).json({ error: 'Forbidden: cannot export another user’s private research.' });
      return;
    }

    try {
      const slug = bundle.project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
      if (format === 'csv') {
        const csv = generateResearchCsv(bundle);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${slug || 'marketmind-report'}.csv"`);
        res.send(csv);
        return;
      }
      const pdf = await generateResearchPdfBuffer(bundle, bundle.reports?.[0]);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${slug || 'marketmind-report'}.pdf"`);
      res.send(pdf);
    } catch (error) {
      res.status(500).json({ error: 'Report export failed.' });
    }
  });

  // --- ALERTS ROUTES ---
  router.get('/alerts', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const alerts = projectStore.listAlertsForUser(req.user!.uid);
    res.json({ alerts });
  });

  router.patch('/alerts/:alertId/read', requireFirebaseAuth, (req: AuthenticatedRequest, res) => {
    const updated = projectStore.markAlertRead(req.params.alertId, req.user!.uid);
    if (!updated) {
      res.status(404).json({ error: 'Alert not found.' });
      return;
    }
    res.json(updated);
  });

  return router;
}
