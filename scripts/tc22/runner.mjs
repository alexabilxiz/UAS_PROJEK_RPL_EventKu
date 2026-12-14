import { createApp } from './src/app.js';
import { query, closePool } from './src/db.js';
import { writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
if (!/^postgresql:\/\/eventku_test:[^@]+@127\.0\.0\.1:\d+\/tc22$/.test(process.env.DATABASE_URL)) throw Error('Expected disposable local DB');
let seed = 0;
function fixedUUID() {
  const hex = createHash('sha256').update('EventKu isolated benchmark ' + seed++).digest('hex');
  return [hex.slice(0,8),hex.slice(8,12),'4'+hex.slice(13,16),'8'+hex.slice(17,20),hex.slice(20,32)].join('-');
}
let child;
if(process.argv.includes('--replica')){
 const server=createApp().listen(0,'127.0.0.1',()=>process.send(server.address().port));
 process.on('disconnect',()=>server.close(()=>closePool().finally(()=>process.exit(0))));
} else {
const org=fixedUUID(), category=fixedUUID();
process.env.JWT_SECRET=randomBytes(48).toString('hex');
const {refreshConfig}=await import('./src/config.js');
refreshConfig();
await query("INSERT INTO organizations(id,name,status) VALUES ($1,'Organisasi k6 sintetis','verified')",[org]);
await query("INSERT INTO categories(id,name) VALUES ($1,'Kategori uji k6')",[category]);
const studentIds = [];
async function session(role,index) {
 const id=fixedUUID(), jti=fixedUUID();
 if (role==='mahasiswa') studentIds.push(id);
 await query("INSERT INTO users(id,name,email,password_hash,role,organization_id,ukwms_verified) VALUES ($1,$2,$3,'fixture-non-login',$4,$5,$6)",
 [id,'Mode A k6 '+index,'k6-'+org.slice(0,8)+'-'+index+'@synthetic.test',role,role==='penyelenggara'?org:null,role==='mahasiswa']);
 await query("INSERT INTO sessions(jti,user_id,expires_at) VALUES ($1,$2,NOW()+INTERVAL '30 minutes')",[jti,id]);
 return jwt.sign({},process.env.JWT_SECRET,{algorithm:'HS256',subject:id,jwtid:jti,expiresIn:'30m'});
}
const organizer=await session('penyelenggara','org'), students=[];
for(let i=0;i<25;i++) students.push(await session('mahasiswa',i));
const events=[], startAt=new Date(Date.now()+604800000).toISOString(), endAt=new Date(Date.now()+608400000).toISOString();
for(let i=0;i<240;i++) {
 const id=fixedUUID(); events.push(id);
 await query("INSERT INTO events(id,organization_id,category_id,title,description,start_at,end_at,location_or_link,poster_url,quota,status) VALUES($1,$2,$3,$4,'Sintetis',$5,$6,'Ruang uji','https://example.org/fixture.png',50,'disetujui')",[id,org,category,'Kegiatan k6 '+i,startAt,endAt]);
}
await query(
  "INSERT INTO registrations (id, event_id, user_id) SELECT uuid, event_id, user_id FROM UNNEST($1::uuid[], $2::uuid[], $3::uuid[]) AS r(uuid,event_id,user_id)",
  [events.slice(0,50).flatMap(() => studentIds.map(() => fixedUUID())),
    events.slice(0,50).flatMap(id => studentIds.map(() => id)),
    events.slice(0,50).flatMap(() => studentIds)],
);
await query("UPDATE events SET reserved_seats = 25 WHERE id = ANY($1::uuid[])", [events.slice(0,50)]);
await query(`
  INSERT INTO users (id,name,email,password_hash,role)
    SELECT md5('usr'||i)::uuid,'Simulasi','bg'||i||'@example.invalid','disabled','mahasiswa' FROM generate_series(1,56) i;
  INSERT INTO events(id,organization_id,category_id,title,description,start_at,end_at,location_or_link,poster_url,quota,status)
    SELECT md5('evt'||i)::uuid,o.id,c.id,'Kegiatan '||i,repeat('Contoh ',25),now()+interval '8 days',now()+interval '9 days','Ruang','https://example.invalid/test',100,
    CASE WHEN i<=18 THEN 'disetujui' WHEN i<=70 THEN 'selesai' ELSE 'draft' END
    FROM generate_series(1,4001) i,organizations o,categories c;
  INSERT INTO registrations(id,event_id,user_id)
    SELECT md5('reg'||i)::uuid,md5('evt'||(19+i/56))::uuid,md5('usr'||(1+i%56))::uuid FROM generate_series(0,2868) i;
  UPDATE events SET reserved_seats=r.n FROM (SELECT event_id,count(*) n FROM registrations GROUP BY event_id) r WHERE id=event_id;
  ANALYZE;
`);
if(process.env.PROFILE==='sessions') for(let i=25;i<100;i++)students.push(await session('mahasiswa',i));
const {rows}=await query('SELECT (SELECT count(*)::int FROM events) AS events,(SELECT count(*)::int FROM users) AS users,(SELECT count(*)::int FROM registrations) AS registrations');
console.log('Data awal '+JSON.stringify(rows[0]));
const server=await new Promise((resolve,reject)=>{const instance=createApp().listen(0,'127.0.0.1',()=>resolve(instance));instance.once('error',reject)});
let second;
if(process.env.PROFILE==='dual'||process.env.PROFILE==='sessions'){
 child=spawn(process.execPath,['runner.mjs','--replica'],{stdio:['ignore','inherit','inherit','ipc'],windowsHide:true});
 second=await new Promise((resolve,reject)=>{child.once('message',resolve);child.once('exit',()=>reject(Error('Replica stopped')))});
}
await writeFile(process.env.EVENTKU_BENCH_DIR+'/k6-private-fixture.json',JSON.stringify({organizer,students,studentIds,events,category,startAt,endAt,second}));
try {
 const result=await new Promise((resolve,reject)=>{
  const test=spawn('k6',['run','--quiet','--no-usage-report','-e','PROFILE='+process.env.PROFILE,'-e','TC_PORT='+server.address().port,'k6-api-submit.js'],{cwd:process.env.EVENTKU_BENCH_DIR,stdio:'inherit',windowsHide:true});
  test.once('error',reject); test.once('close',resolve);
 });
 const {rows:[audit]}=await query("SELECT count(*) FILTER (WHERE reserved_seats<>actual OR actual>quota)::int AS inconsistent, sum(actual)::int AS registrations FROM (SELECT e.id,e.quota,e.reserved_seats,count(r.id) AS actual FROM events e LEFT JOIN registrations r ON r.event_id=e.id GROUP BY e.id) x");
 console.log('Audit',audit);
 const file=process.env.EVENTKU_BENCH_DIR+'/k6-submit-summary.json';
 const metrics=JSON.parse(await (await import('node:fs/promises')).readFile(file,'utf8'));
 await writeFile(file,JSON.stringify({...metrics,audit}));
 process.exitCode=result||Number(audit.inconsistent!==0);
} finally {
 child?.disconnect();await new Promise(resolve=>server.close(resolve));
 await closePool();
}

}
