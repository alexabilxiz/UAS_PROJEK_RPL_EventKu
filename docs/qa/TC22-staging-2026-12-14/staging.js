import http from 'k6/http';
import { sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';
import exec from 'k6/execution';
const fixture = JSON.parse(open('./k6-private-fixture.json'));
const base = 'https://eventku-tc22-c9b7a3.kilap-prototype.workers.dev/api/v1';
if(!fixture.key) throw Error('Missing staging key');
const guard = { 'X-TC22-Key': fixture.key };
const catalogOnly = __ENV.PROFILE === 'catalog50';
const names = catalogOnly ? ['catalog'] : ['catalog', 'participants', 'submit', 'proposal', 'rsvp'];
const latency = Object.fromEntries(names.map(name => [name, new Trend(name + '_ms', true)]));
const failure = Object.fromEntries(names.map(name => [name, new Rate(name + '_failure')]));
export const options = {
  maxRedirects: 0,
  thresholds: Object.fromEntries(names.flatMap(n=>[[n+'_ms', ['p(95)<=' + (['catalog','participants'].includes(n)?500:1000)]],[n+'_failure',['rate==0']]])),
  summaryTrendStats: ['count', 'med', 'avg', 'p(95)', 'p(99)'],
  scenarios: catalogOnly ? { catalog: {executor:'constant-vus',vus:50,duration:'60s',exec:'catalog'} } : {
    catalog: { executor: 'constant-vus', vus: 15, duration: '5m', exec: 'catalog' },
    reads: { executor: 'constant-vus', vus: 10, duration: '5m', exec: 'participants' },
    submissions: { executor: 'constant-vus', vus: 12, duration: '5m', exec: 'proposal' },
    registrations: { executor: 'constant-vus', vus: 13, duration: '5m', exec: 'rsvp' },
  },
};
function record(name, duration, passed) {
  latency[name].add(duration);
  failure[name].add(!passed);
}
const organizerHeaders = { headers: { ...guard, 'Content-Type': 'application/json', Authorization: 'Bearer ' + fixture.organizer } };
export function catalog() {
  const response = http.get(base + '/events?page=1&limit=20', {headers:guard});
  record('catalog', response.timings.duration, response.status === 200 && response.json('data').length === 20 && response.json('total') === 258);
  sleep(1);
}
export function participants() {
  const id = fixture.events[exec.vu.idInTest % 50];
  const response = http.get(base + '/organizer/events/' + id + '/participants', organizerHeaders);
  record('participants', response.timings.duration, response.status === 200 && response.json('total') === 25);
  sleep(2);
}
export function proposal() {
  const data = JSON.stringify({ title: 'Pengajuan sintetis', description: 'Uji beban staging', categoryId: fixture.category,
    startAt: fixture.startAt, endAt: fixture.endAt, locationOrLink: 'Ruang uji',
    posterUrl: 'https://example.org/fixture.png', quota: 50 });
  const draft = http.post(base + '/events', data, organizerHeaders);
  if (draft.status === 201) {
    const response = http.patch(base + '/events/' + draft.json('eventId') + '/submit', null, organizerHeaders);
    const accepted = response.status === 200 && response.json('status') === 'menunggu_moderasi';
    record('submit', response.timings.duration, accepted);
    record('proposal', draft.timings.duration + response.timings.duration, accepted);
  } else {
    record('proposal', draft.timings.duration, false);
  }
  sleep(2);
}
export function rsvp() {
  const seq = exec.scenario.iterationInTest;
  const response = http.post(base + '/events/' + fixture.events[50 + Math.floor(seq / 25)] + '/registrations', null,
    { headers: { ...guard, Authorization: 'Bearer ' + fixture.students[seq % 25] } });
  record('rsvp', response.timings.duration, response.status === 201);
  sleep(2);
}
export function handleSummary(data) {
  const result = Object.fromEntries(names.map(name => [name, {
    latency: data.metrics[name + '_ms']?.values,
    failed: data.metrics[name + '_failure']?.values,
  }]));
  result.httpRequests=data.metrics.http_reqs.values.count;
  result.httpFailed=data.metrics.http_req_failed.values.passes;
  result.iterations=data.metrics.iterations.values.count;
  result.durationMs=data.state.testRunDurationMs;
  return { 'k6-submit-summary.json': JSON.stringify(result, null, 2), stdout: JSON.stringify(result) + '\n' };
}
