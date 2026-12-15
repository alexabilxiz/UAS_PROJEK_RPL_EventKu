import http from 'k6/http';
import { sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';
import exec from 'k6/execution';
const fixture = JSON.parse(open('./k6-private-fixture.json'));
function base(){return 'http://127.0.0.1:' + (fixture.second && (__VU+__ITER)%2 ? fixture.second : __ENV.TC_PORT) + '/api/v1'}
const names = __ENV.PROFILE==='sessions'?['identity']:['catalog', 'participants', 'submit', 'proposal', 'rsvp'];
const latency = Object.fromEntries(names.map(name => [name, new Trend(name + '_ms', true)]));
const failure = Object.fromEntries(names.map(name => [name, new Rate(name + '_failure')]));
export const options = {
  thresholds: Object.fromEntries(names.flatMap(n=>[[n+'_ms', ['p(95)<=' + (['catalog','participants','identity'].includes(n)?500:1000)]],[n+'_failure',['rate==0']]])),
  summaryTrendStats: ['count', 'avg', 'p(95)', 'p(99)'],
  scenarios: __ENV.PROFILE === 'sessions' ? { identities:{ executor:'constant-vus',vus:100,duration:'1m',exec:'identity' } } : __ENV.PROFILE === 'dual' ? {
    catalog:{executor:'constant-vus',vus:30,duration:'5m',exec:'catalog'},
    reads:{executor:'constant-vus',vus:20,duration:'5m',exec:'participants'},
    submissions:{executor:'constant-vus',vus:25,duration:'5m',exec:'proposal'},
    registrations:{executor:'constant-vus',vus:25,duration:'5m',exec:'rsvp'},
  } : __ENV.PROFILE === 'steady' ? {
    catalog: { executor: 'constant-vus', vus: 15, duration: '5m', exec: 'catalog' },
    reads: { executor: 'constant-vus', vus: 10, duration: '5m', exec: 'participants' },
    submissions: { executor: 'constant-vus', vus: 12, duration: '5m', exec: 'proposal' },
    registrations: { executor: 'constant-vus', vus: 13, duration: '5m', exec: 'rsvp' },
  } : {
    catalog: { executor: 'ramping-vus', startVUs: 1, exec: 'catalog', stages: [
      { duration: '30s', target: 50 }, { duration: '60s', target: 50 }, { duration: '30s', target: 0 },
    ] },
    reads: { executor: 'constant-vus', vus: 50, duration: '1m', startTime: '2m5s', exec: 'participants' },
    submissions: { executor: 'constant-vus', vus: 25, duration: '1m', startTime: '3m10s', exec: 'proposal' },
    registrations: { executor: 'constant-vus', vus: 25, duration: '1m', startTime: '3m10s', exec: 'rsvp' },
  },
};
function record(name, duration, passed) {
  latency[name].add(duration);
  failure[name].add(!passed);
}
const organizerHeaders = { headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + fixture.organizer } };
export function identity(){
  const i=exec.vu.idInTest-1;
  const response=http.get(base()+'/auth/me',{headers:{Authorization:'Bearer '+fixture.students[i]}});
  record('identity',response.timings.duration,response.status===200 && response.json('userId')===fixture.studentIds[i]);
  sleep(1);
}
export function catalog() {
  const response = http.get(base() + '/events?page=1&limit=20');
  record('catalog', response.timings.duration, response.status === 200 && response.json('data').length === 20 && response.json('total') === 258);
  sleep(1);
}
export function participants() {
  const id = fixture.events[exec.vu.idInTest % 50];
  const response = http.get(base() + '/organizer/events/' + id + '/participants', organizerHeaders);
  record('participants', response.timings.duration, response.status === 200 && response.json('total') === 25);
  sleep(2);
}
export function proposal() {
  const data = JSON.stringify({ title: 'Pengajuan sintetis', description: 'Uji beban lokal', categoryId: fixture.category,
    startAt: fixture.startAt, endAt: fixture.endAt, locationOrLink: 'Ruang uji',
    posterUrl: 'https://example.org/fixture.png', quota: 50 });
  const draft = http.post(base() + '/events', data, organizerHeaders);
  if (draft.status === 201) {
    const response = http.patch(base() + '/events/' + draft.json('eventId') + '/submit', null, organizerHeaders);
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
  const response = http.post(base() + '/events/' + fixture.events[50 + Math.floor(seq / 25)] + '/registrations', null,
    { headers: { Authorization: 'Bearer ' + fixture.students[seq % 25] } });
  record('rsvp', response.timings.duration, response.status === 201);
  sleep(2);
}
export function handleSummary(data) {
  const result = Object.fromEntries(names.map(name => [name, {
    latency: data.metrics[name + '_ms']?.values,
    failed: data.metrics[name + '_failure']?.values,
  }]));
  result.http=data.metrics.http_reqs.values;result.vus=data.metrics.vus.values;return { 'k6-submit-summary.json': JSON.stringify(result, null, 2), stdout: JSON.stringify(result) + '\n' };
}
