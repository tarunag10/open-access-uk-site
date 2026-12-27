import assert from 'node:assert/strict';
import test from 'node:test';
import { publicRepositories } from '../src/repositories.js';
import { workflows } from '../src/workflows.js';

const MONOREPO = 'tarunag10/open-access-uk';

test('repository metadata ids are unique and slugs line up', () => {
  const ids = publicRepositories.map((repo) => repo.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(publicRepositories.length, 7);

  for (const repo of publicRepositories) {
    if (repo.repo === MONOREPO) {
      // Tools that live in the open-access-uk monorepo link to their folder.
      assert.equal(repo.githubUrl, `https://github.com/${MONOREPO}/tree/main/${repo.id}`);
    } else {
      assert.equal(repo.githubUrl, `https://github.com/tarunag10/${repo.id}`);
      assert.equal(repo.repo, `tarunag10/${repo.id}`);
    }
    assert.match(repo.demo, /^https:\/\//);
    assert.ok(repo.name && repo.summary && repo.risk_level);
    assert.ok(['low', 'medium', 'high'].includes(repo.risk_level));
  }
});

test('monorepo-hosted tools point at folders that exist in open-access-uk', () => {
  const hosted = publicRepositories.filter((repo) => repo.repo === MONOREPO);
  assert.deepEqual(hosted.map((repo) => repo.id).sort(), ['case-builder', 'foi-tracker']);
  for (const repo of hosted) {
    assert.equal(repo.githubUrl, `https://github.com/${MONOREPO}/tree/main/${repo.id}`);
  }
  // Only the case-builder demo still has a live deployment; foi-tracker's
  // standalone vercel.app project returns DEPLOYMENT_NOT_FOUND.
  const foi = hosted.find((repo) => repo.id === 'foi-tracker');
  assert.equal(foi.demo, 'https://github.com/tarunag10/open-access-uk/tree/main/foi-tracker');
  const builder = hosted.find((repo) => repo.id === 'case-builder');
  assert.equal(builder.demo, 'https://case-builder.vercel.app/');
});

test('every workflow has a title, body and ordered steps', () => {
  const keys = Object.keys(workflows);
  assert.deepEqual(keys, ['information', 'forms', 'escalate', 'contribute']);
  for (const workflow of Object.values(workflows)) {
    assert.ok(workflow.title && workflow.body);
    assert.ok(Array.isArray(workflow.steps) && workflow.steps.length >= 2);
  }
});
