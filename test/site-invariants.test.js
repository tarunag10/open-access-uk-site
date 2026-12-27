import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { runInvariants } from '../scripts/site-invariants.mjs';

test('all deterministic site invariants hold', () => {
  const results = runInvariants();
  const failed = results.filter((result) => !result.ok);
  assert.deepEqual(
    failed.map((result) => `${result.id}: ${result.detail}`),
    []
  );
  assert.ok(results.length >= 20, `expected a broad invariant set, got ${results.length}`);
});

test('committed bundle src/app.js matches the leaf modules in src/', () => {
  execFileSync(process.execPath, ['scripts/sync-bundle.mjs', '--check'], { stdio: 'pipe' });
});

test('contrast helper matches WCAG relative luminance maths', async () => {
  const { contrastRatio } = await import('../scripts/site-invariants.mjs');
  assert.equal(Math.round(contrastRatio('#ffffff', '#000000') * 100) / 100, 21);
  assert.ok(Math.abs(contrastRatio('#0000ff', '#ffffff') - 8.59) < 0.02);
});
