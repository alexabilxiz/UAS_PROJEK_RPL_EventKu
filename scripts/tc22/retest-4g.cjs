const {chromium}=require('../../frontend/node_modules/playwright');
const fs=require('node:fs');
const dir=process.argv[2],base='https://eventku-ukwms.vercel.app';
(async()=>{
 const browser=await chromium.launch();
 const result={base,started:new Date().toISOString(),browser:browser.version(),width:360,height:800,cache:'new context, disabled cache, no service worker',mbps:4,rtt_ms:170,threshold_ms:3000,samples:[]};
 try{
 for(let n=1;n<=3;n++)for(const path of ['/','/events']){
 const ctx=await browser.newContext({viewport:{width:360,height:800},serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page),errors=[],api=[];
 page.on('pageerror',e=>errors.push(e.name));
 page.on('response',r=>{const u=new URL(r.url());if(u.origin===base&&u.pathname.startsWith('/api/'))api.push([u.pathname,r.status()])});
 await cdp.send('Network.enable');
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:170,downloadThroughput:500000,uploadThroughput:500000,connectionType:'cellular4g'});
 const at=new Date().toISOString();
 const response=await page.goto(base+path,{waitUntil:'load',timeout:45000});
 await page.locator('h1').first().waitFor({state:'visible',timeout:15000});
 const heading_ms=await page.evaluate(()=>Math.round(performance.now()));
 await page.getByText(path==='/'?/Pengalaman baru/i:/\d+ event tersedia/i).first().waitFor({timeout:20000});
 await page.waitForLoadState('networkidle',{timeout:20000});
 const metrics=await page.evaluate(()=>{let nav=performance.getEntriesByType('navigation')[0];return {load_ms:Math.round(nav.loadEventEnd-nav.startTime),dom_ms:Math.round(nav.domContentLoadedEventEnd),width:innerWidth,heading:document.querySelector('h1').innerText.slice(0,70)}});
 const valid=response.status()===200 && metrics.width===360 && metrics.load_ms>0 && errors.length===0 && api.every(a=>a[1]===200);
 result.samples.push({path,n,at,status:response.status(),...metrics,heading_ms,valid,errors,api});
 console.log(path,n,metrics.load_ms,heading_ms,valid);
 if(n===3)await page.screenshot({path:dir+'/'+(path==='/'?'beranda':'katalog')+'.png'});
 }finally{await ctx.close()}
 }
 result.means=['/','/events'].map(path=>{let s=result.samples.filter(x=>x.path===path);return {path,load_ms:s.reduce((a,x)=>a+x.load_ms,0)/3,heading_ms:s.reduce((a,x)=>a+x.heading_ms,0)/3}});
 result.pass=result.samples.length===6 && result.samples.every(s=>s.valid)&&result.means.every(x=>x.load_ms<=3000);
 }finally{await browser.close();fs.writeFileSync(dir+'/TC-21.json',JSON.stringify(result,null,2),{flag:'wx'})}
})().catch(e=>{console.error(e);process.exitCode=1});
