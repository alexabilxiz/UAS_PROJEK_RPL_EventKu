import http from "k6/http";
import {sleep,check} from "k6";
import {Trend} from "k6/metrics";
const hosts={vercel:"https://eventku-ukwms.vercel.app",worker:"https://uas-projek-rpl-eventku.yuhugelo4.workers.dev"};
const trends={vercel:new Trend("vercel_health",true),worker:new Trend("worker_health",true)};
export const options={summaryTrendStats:["count","min","med","p(95)","max"],thresholds:{checks:["rate==1"]}};
export default function(){
 for(let i=0;i<20;i++){
 for(const k of (i%2?Object.keys(hosts).reverse():Object.keys(hosts))){
 const r=http.get(hosts[k]+"/health",{redirects:0,timeout:"10s"});
 if(!check(r,{ok:r=>r.status===200&&r.json("status")==="ok"}))return;
 trends[k].add(r.timings.duration);
 sleep(1);
 }}}
export function handleSummary(d){return {stdout:JSON.stringify({checks:d.metrics.checks.values,vercel:d.metrics.vercel_health.values,worker:d.metrics.worker_health.values})}}
