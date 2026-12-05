import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { clampNonEmpty, sanitizeFirestoreValue, VALID_SOURCE_TYPES } from '../src/utils/firestoreSanitize';

test('sanitizeFirestoreValue recursively strips undefined and non-finite numbers', () => {
  const dirty = {
    period: '2026 Q1',
    actualValue: 42,
    forecastValue: undefined,
    ratio: Number.NaN,
    nested: {
      ok: 'yes',
      missing: undefined,
      items: ['a', undefined, { x: 1, y: undefined }],
    },
  };

  const clean = sanitizeFirestoreValue(dirty);
  assert.equal('forecastValue' in clean, false);
  assert.equal(clean.ratio, null);
  assert.equal('missing' in clean.nested, false);
  assert.equal(clean.nested.items.length, 2);
  assert.deepEqual(clean.nested.items[1], { x: 1 });
});

test('clampNonEmpty provides non-empty fallback and enforces max length', () => {
  assert.equal(clampNonEmpty('   ', 'Default Title', 180), 'Default Title');
  assert.equal(clampNonEmpty(undefined, 'Fallback', 50), 'Fallback');
  assert.equal(clampNonEmpty('x'.repeat(300), 'Fallback', 200).length, 200);
});

test('VALID_SOURCE_TYPES matches firebase-blueprint.json ResearchSource enum', () => {
  const blueprintRaw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8');
  const blueprint = JSON.parse(blueprintRaw) as {
    entities: {
      ResearchSource: {
        properties: {
          sourceType: { enum: string[] };
        };
      };
    };
  };
  const blueprintEnum = blueprint.entities.ResearchSource.properties.sourceType.enum;
  assert.deepEqual([...VALID_SOURCE_TYPES].sort(), [...blueprintEnum].sort());
});

test('firestore.rules safely guards resource == null on allow get across user collections', () => {
  const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  for (const col of [
    'researchProjects',
    'researchSources',
    'agentResults',
    'competitors',
    'customerFeedback',
    'marketTrends',
    'researchReports',
    'alerts',
  ]) {
    const matchIdx = rules.indexOf(`match /${col}/`);
    assert.ok(matchIdx >= 0, `Missing match block for ${col}`);
    const snippet = rules.slice(matchIdx, matchIdx + 220);
    assert.ok(
      snippet.includes('resource == null || isOwner(existing().userId)'),
      `Expected resource == null guard on allow get for ${col}`
    );
  }
});
