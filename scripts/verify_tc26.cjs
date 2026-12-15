// Run from the project root with age, PostgreSQL 18 and gh in PATH.
// node scripts/verify_tc26.cjs <identity-file> 2026-12-14
const {spawnSync}=require("node:child_process"),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
const [key,day]=process.argv.slice(2);
if(!key||!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error("Expected identity file and YYYY-MM-DD (WIB)");
const repo='alexabilxiz/UAS_PROJEK_RPL_EventKu';
function github(endpoint){
 const res=spawnSync('gh',['api','repos/'+repo+'/'+endpoint],{windowsHide:true,timeout:60000,maxBuffer:8*1024*1024});
 if(res.status!==0)throw Error('GitHub metadata unavailable');
 return JSON.parse(res.stdout);
}
const runs=github('actions/workflows/db-backup.yml/runs?event=schedule&branch=main&per_page=30').workflow_runs;
const localDay=r=>new Date(Date.parse(r.created_at)+7*3600000).toISOString().slice(0,10);
const run=runs.find(r=>localDay(r)===day && r.conclusion==='success');
if(!run){console.log('No successful scheduled run for '+day+' WIB',runs.filter(r=>localDay(r)===day).map(r=>r.conclusion||r.status));process.exit(2);}
const workflow=github('contents/.github/workflows/db-backup.yml?ref='+run.head_sha);
const clean=s=>s.replace(/\r/g,'').trim();
const live=clean(Buffer.from(workflow.content,'base64').toString()).split('\n').filter(l=>!l.includes('# TC26-once ')).join('\n');
if(live!==clean(fs.readFileSync('.github/workflows/db-backup.yml','utf8')))throw Error('Review changed workflow before restore');
const api='actions/runs/'+run.id;
const job=github(api+'/jobs').jobs.find(j=>j.conclusion==='success'&&['Encrypt PostgreSQL backup','Upload encrypted backup'].every(name=>j.steps.some(s=>s.name===name&&s.conclusion==='success')));
if(!job)throw Error('Missing steps');
const item=github(api+'/artifacts').artifacts.find(a=>a.name==='eventku-db-backup-'+run.id+'-'+run.run_attempt&&!a.expired);
if(!item||!item.size_in_bytes)throw Error('Missing artifact');
const dest=fs.mkdtempSync(path.join(os.tmpdir(),'eventku-encrypted-'));
if(spawnSync('gh',['run','download',String(run.id),'-R',repo,'-n',item.name,'-D',dest],{windowsHide:true,timeout:120000}).status!==0)throw Error('Download failed');
const files=fs.readdirSync(dest);
if(files.length!==1||!/^eventku-\d{8}T\d{6}Z\.dump\.age$/.test(files[0]))throw Error('Unexpected archive');
const archive=path.join(dest,files[0]);
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG|DATABASE_URL/i.test(k)));
Object.assign(env,{PGUSER:"eventku_test",PGHOST:"127.0.0.1",PGPORT:String(crypto.randomInt(49152,64000)),PGPASSWORD:crypto.randomBytes(32).toString("hex"),PGDATABASE:"postgres",PGCONNECT_TIMEOUT:"4"});
function call(name,args,input){
 let r=spawnSync(name,args,{env,input,windowsHide:true,maxBuffer:128*1024*1024,timeout:90000,stdio:name==='pg_ctl'?'ignore':'pipe'});
 if(r.status!==0)throw Error(name+" "+r.status+" "+(r.error?.code||'')+" "+(r.stderr?.toString().match(/(?:ERROR|FATAL):[^\r\n]*/)?.[0]||'').slice(0,95));
 return r.stdout;
}
const dump=call('age',['-d','-i',key,archive]);
if(dump.subarray(0,5).toString()!=='PGDMP')throw Error("format");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),"tc26-")),db=path.join(dir,'pg'),pw=path.join(dir,'pw');
let active=false, report;
try{
 fs.writeFileSync(pw,env.PGPASSWORD+'\n',{mode:0o600});
 call("initdb",['-D',db,'-U',env.PGUSER,'--auth=scram-sha-256','--pwfile='+pw,'--locale=C','-E','UTF8']);
 fs.unlinkSync(pw);
 call('pg_ctl',['-D',db,'-l',path.join(dir,'log'),'-o','-h 127.0.0.1 -p '+env.PGPORT,'-w','start']);active=true;
 call('createdb',['check_restore']);
 call('pg_restore',['--exit-on-error','--no-owner','--no-privileges','--single-transaction','-d','check_restore'],dump);
 const sql=q=>call("psql",['-XqAt','-v','ON_ERROR_STOP=1','-d','check_restore'],q).toString().trim();
 const expected=[...fs.readFileSync('backend/db/schema.sql','utf8').matchAll(/CREATE TABLE IF NOT EXISTS (\w+)/gi)].map(m=>m[1]);
 const tables=sql("SELECT tablename FROM pg_tables WHERE schemaname='public'").split(/\r?\n/);
 if(expected.length!==17||!expected.every(t=>tables.includes(t)))throw Error("schema mismatch "+tables.length);
 for(let t of expected)sql('SELECT count(*) FROM public."'+t+'"');
 const fk=Number(sql("SELECT count(*) FROM pg_constraint WHERE contype='f' AND connamespace='public'::regnamespace AND convalidated"));
 if(fk<23||sql("SELECT count(*) FROM pg_constraint WHERE NOT convalidated")!=='0'||sql("SELECT count(*) FROM pg_index WHERE NOT indisvalid")!=='0')throw Error("constraints "+fk);
 report={source:run.html_url,event:run.event,date_wib:day,commit:run.head_sha,created_at:run.created_at,artifact_bytes:item.size_in_bytes,github_digest:item.digest,encrypt_upload:job.conclusion,checked_at:new Date().toISOString(),archive:path.basename(archive),sha256_encrypted:crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex'),postgres:sql('SHOW server_version'),decrypted:true,restore:'PASS',public_tables:tables.length,expected_tables_read:expected.length,validated_fk:fk,invalid_indexes:0};
}finally{
 dump.fill(0);
 if(active)call('pg_ctl',['-D',db,'-m','fast','-w','stop']);
 if(path.dirname(dir)===path.resolve(os.tmpdir())&&path.basename(dir).startsWith('tc26-'))fs.rmSync(dir,{recursive:true,force:true,maxRetries:5});
}
report.temporary_cluster_removed=!fs.existsSync(dir);
if(!report.temporary_cluster_removed)throw Error('Cleanup incomplete');
fs.unlinkSync(archive);
fs.rmdirSync(dest);
const file='docs/qa/TC-26-restore-'+run.run_number+'.json';
fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log('PASS',file);

