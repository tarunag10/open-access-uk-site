// Deterministic site evals: offline, no network, no LLM.
// Usage: node evals/run-evals.mjs
import { runInvariants } from '../scripts/site-invariants.mjs';

const results = runInvariants();
let failed = 0;
for (const result of results) {
  const mark = result.ok ? 'PASS' : 'FAIL';
  console.log(`${mark} ${result.id}${result.detail ? ` — ${result.detail}` : ''}`);
  if (!result.ok) failed += 1;
}
console.log(`\n${results.length - failed}/${results.length} site invariants passed`);
if (failed) process.exit(1);
