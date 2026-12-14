// Run from the project root after installing the frontend dependencies and Chromium.
const {chromium}=require('../../frontend/node_modules/playwright');
const fs=require('node:fs');
const path=require('node:path');
const base='https://eventku-ukwms.vercel.app';
const folder=process.argv[2];
if(!folder || fs.existsSync(folder)) throw Error('Choose a new output folder');
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const report={at:new Date().toISOString(),base,api:[],pages:[]};
 const collection=require('../../docs/postman/EventKu_Production_Smoke_postman_collection.json');
 for(const item of collection.item){
   const url=new URL(item.request.url.raw||item.request.url);
   if(url.origin!==base || item.request.method!=='GET')throw Error('Only public GET requests allowed');
   const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(15000)});
   const json=await res.json();
   const isEvents=url.pathname==='/api/v1/events';
   const valid=res.status===200 && (url.pathname==='/health'?json.status==='ok':
    Array.isArray(json.data)&&(!isEvents||Number.isInteger(json.total)));
   report.api.push({path:url.pathname,status:res.status,valid,count:json.data?.length,total:json.total});
 }
 const browser=await chromium.launch();
 report.browser=browser.version();
 try{
 for(const [width,height] of [[1440,900],[360,800]]){
  const ctx=await browser.newContext({viewport:{width,height}});
  for(const [route,label] of [['/','beranda'],['/events','katalog'],['/events/calendar','kalender'],['/login','masuk']]){
   const page=await ctx.newPage(), errors=[],api=[];
   page.on('pageerror',e=>errors.push(e.name));
   page.on('response',r=>{let u=new URL(r.url());if(u.origin===base && u.pathname.startsWith('/api/'))api.push([u.pathname,r.status()]);});
   const res=await page.goto(base+route,{waitUntil:'load',timeout:30000});
   await page.waitForLoadState('networkidle',{timeout:15000}).catch(()=>{});
   const text=await page.locator('body').innerText();
   const heading=(await page.locator('h1').allTextContents()).join(' ').slice(0,80);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   const visible=[/Pengalaman baru/i,/\d+ event tersedia/i,/Kalender event/i,/Masuk ke EventKu/i][['beranda','katalog','kalender','masuk'].indexOf(label)].test(text);
   const valid=!!(res.status()===200 && visible && !errors.length && overflow<=0 && api.every(([,code])=>code===200) && !await page.locator('[role=alert]:visible').count());
   let result={width,route,heading,status:res.status(),overflow,errors,api,visible,valid};
   report.pages.push(result);console.log(JSON.stringify(result));
   await page.screenshot({path:path.join(folder,label+'-'+width+'.png')});
   await page.close();
  }
  await ctx.close();
 }
 }finally{await browser.close();fs.writeFileSync(path.join(folder,'checks.json'),JSON.stringify(report,null,2));}
 console.log(report.api);
 if([...report.api,...report.pages].some(r=>!r.valid))process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1});
