import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const read = file => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
const runs = [read('ord.json'), read('ord2.json')];
assert.equal(runs[0].version, runs[1].version);
function percentile(values, q) {
  const sorted = [...values].sort((a,b) => a-b);
  const rank = q*(sorted.length-1);
  const i = Math.floor(rank);
  return sorted[i] + (sorted[Math.ceil(rank)] - sorted[i])*(rank-i);
}
function stats(samples) {
  const ms = samples.map(s => s.ms);
  const db = samples.map(s => Number(s.serverTiming.split('db;dur=')[1]));
  assert.ok(db.every(Number.isFinite));
  return {
    count: ms.length, median: percentile(ms,.5), p95: percentile(ms,.95),
    over500: ms.filter(n => n > 500).length, max: Math.max(...ms),
    dbMedian: percentile(db,.5), dbP95: percentile(db,.95),
    placements: [...new Set(samples.map(s => s.placement))],
    totals: [...new Set(samples.map(s => s.total))],
  };
}
const result = {};
for (const host of ['vercel','worker']) {
  const groups = runs.map(run => {
    const samples = run.samples.filter(s => s.host === host);
    assert.equal(samples.length, run.catalog[host].http_ms.count);
    assert.ok(samples.every(s => s.valid && s.status === 200));
    assert.ok(Math.abs(stats(samples).p95-run.catalog[host].http_ms['p(95)']) < .001);
    return samples;
  });
  result[host] = stats(groups.flat());
}
console.log(JSON.stringify(result,null,2));
