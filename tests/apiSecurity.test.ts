import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import http from 'node:http';
import { createApiRouter } from '../server/routes/api';

function startTestApp(): Promise<{ server: http.Server; baseUrl: string }> {
  const app = express();
  app.use(express.json());
  app.use('/api', createApiRouter());

  return new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
      }
    });
  });
}

test('API health, status, demo bundle, demo exports, and auth enforcement', async () => {
  const { server, baseUrl } = await startTestApp();
  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as { status: string };
    assert.equal(health.status, 'ok');

    const statusRes = await fetch(`${baseUrl}/api/status`);
    assert.equal(statusRes.status, 200);
    const sysStatus = (await statusRes.json()) as {
      ibmGranite: { configured: boolean; tested: boolean; connectionVerified: boolean };
    };
    assert.equal(typeof sysStatus.ibmGranite.configured, 'boolean');
    assert.equal(typeof sysStatus.ibmGranite.tested, 'boolean');
    assert.equal(typeof sysStatus.ibmGranite.connectionVerified, 'boolean');
    if (!sysStatus.ibmGranite.configured) {
      assert.equal(sysStatus.ibmGranite.connectionVerified, false);
    }

    const demoRes = await fetch(`${baseUrl}/api/demo/bundle`);
    assert.equal(demoRes.status, 200);
    const demo = (await demoRes.json()) as { project: { dataMode: string } };
    assert.equal(demo.project.dataMode, 'demo_sample');

    const demoPdfRes = await fetch(`${baseUrl}/api/demo/export?format=pdf`);
    assert.equal(demoPdfRes.status, 200);
    const pdfBytes = Buffer.from(await demoPdfRes.arrayBuffer());
    assert.equal(pdfBytes.subarray(0, 5).toString('utf8'), '%PDF-');

    const demoCsvRes = await fetch(`${baseUrl}/api/demo/export?format=csv`);
    assert.equal(demoCsvRes.status, 200);
    const csvText = await demoCsvRes.text();
    assert.ok(csvText.includes('MarketMind AI Structured Research Export'));

    // Verify protected routes reject unauthenticated callers
    const unauthResearch = await fetch(`${baseUrl}/api/research`);
    assert.equal(unauthResearch.status, 401);

    const unauthCreate = await fetch(`${baseUrl}/api/research`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauthorized Test' }),
    });
    assert.equal(unauthCreate.status, 401);

    const unauthAlerts = await fetch(`${baseUrl}/api/alerts`);
    assert.equal(unauthAlerts.status, 401);

    const unauthTestGranite = await fetch(`${baseUrl}/api/status/test-granite`, {
      method: 'POST',
    });
    assert.equal(unauthTestGranite.status, 401);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
