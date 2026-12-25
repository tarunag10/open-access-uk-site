import assert from 'node:assert/strict';
import test from 'node:test';
import { publicRepositories } from '../src/repositories.js';
import { workflows } from '../src/workflows.js';

test('repository metadata ids are unique and slugs line up', () => {
  const ids = publicRepositories.map((repo) => repo.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(publicRepositories.length, 7);

  for (const repo of publicRepositories) {
    assert.equal(repo.githubUrl, `https://github.com/tarunag10/${repo.id}`);
    assert.equal(repo.repo, `tarunag10/${repo.id}`);
    assert.match(repo.demo, /^https:\/\//);
    assert.ok(repo.name && repo.summary && repo.risk_level);
    assert.ok(['low', 'medium', 'high'].includes(repo.risk_level));
  }
});

test('every workflow has a title, body and ordered steps', () => {
  const keys = Object.keys(workflows);
  assert.deepEqual(keys, ['information', 'forms', 'escalate', 'contribute']);
  for (const workflow of Object.values(workflows)) {
    assert.ok(workflow.title && workflow.body);
    assert.ok(Array.isArray(workflow.steps) && workflow.steps.length >= 2);
  }
});
