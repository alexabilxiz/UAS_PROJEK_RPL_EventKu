import http from 'k6/http';
import { sleep, fail } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const hosts = {
  vercel: 'https://eventku-ukwms.vercel.app',
  worker: 'https://uas-projek-rpl-eventku.yuhugelo4.workers.dev',
};
const bases = Object.keys(hosts);
const rounds = Number(__ENV.CATALOG_ROUNDS || 20);
if (!Number.isInteger(rounds) || rounds < 1 || rounds > 100) throw Error('CATALOG_ROUNDS must be 1–100');
const timings = Object.fromEntries(bases.map(k=>[k,new Trend(k+'_catalog_ms',true)]));
const errors = Object.fromEntries(bases.map(k=>[k,new Rate(k+'_failed')]));
export const options = {
  vus: 1, iterations: 1,
  summaryTrendStats:['count','min','med','p(95)','max'],
  thresholds:{
    vercel_failed:['rate==0'],worker_failed:['rate==0'],
    vercel_catalog_ms:['p(95)<500'],worker_catalog_ms:['p(95)<500'],
  },
};
export default function () {
  for(let i=0;i<rounds;i++){
    for(const k of (i%2 ? [...bases].reverse() : bases)){
      const r = http.get(hosts[k]+'/api/v1/events?page=1&limit=20',{redirects:0,timeout:'10s'});
      let obj={};
      try{obj=r.json()||{};}catch{}
      const valid=r.status===200 && Array.isArray(obj.data) && Number.isInteger(obj.total) &&
        obj.total>=0 && obj.data.length===Math.min(20,obj.total);
      errors[k].add(!valid);
      if(valid) timings[k].add(r.timings.duration);
      console.log('EVENTKU_RESULT '+JSON.stringify({host:k,iteration:i+1,at:new Date().toISOString(),
        status:r.status,valid,total:obj.total,ms:r.timings.duration,waiting:r.timings.waiting,
        placement:r.headers['Cf-Placement']||null,serverTiming:r.headers['Server-Timing']||null,
        cache:r.headers['X-Vercel-Cache']||r.headers['Cf-Cache-Status']||null}));
      if(!valid) fail('Unexpected response. Stopping read checks.');
      sleep(2);
    }
  }
}
export function handleSummary(d) {
  const result=Object.fromEntries(bases.map(k=>[k,{base:hosts[k],http_ms:d.metrics[k+'_catalog_ms']?.values,failures:d.metrics[k+'_failed']?.values}]));
  return {stdout:JSON.stringify(result)+'\n'};
}
