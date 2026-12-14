import http from 'k6/http';
import { sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';
const latency = new Trend('catalog_ms', true);
const errors = new Rate('catalog_failure');
export const options = {
  vus: 50, duration: '30s',
  thresholds: { catalog_failure: ['rate==0'], catalog_ms: ['p(95)<=500'] },
  summaryTrendStats: ['count', 'avg', 'p(95)', 'p(99)'],
};
export default function () {
  const r = http.get('http://127.0.0.1:' + __ENV.TC_PORT + '/api/v1/events?page=1&limit=20');
  latency.add(r.timings.duration);
  errors.add(!(r.status === 200 && r.json('data').length === 20 && r.json('total') === 258));
  sleep(1);
}
export function handleSummary(data) {
  return { 'k6-submit-summary.json': JSON.stringify({
    latency: data.metrics.catalog_ms.values, errors: data.metrics.catalog_failure.values
  }) };
}
