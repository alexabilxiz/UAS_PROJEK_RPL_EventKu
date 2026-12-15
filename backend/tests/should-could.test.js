import {test,expect} from '@jest/globals';
import {createHash} from 'node:crypto';
import {setupDatabase,createUser,createCategory,createOrganization,eventBody,api,bearer} from './helpers.js';
import {sendPasswordReset} from '../src/lib/resetMail.js';
import {completeFinishedEvents,sendReminders} from '../src/lib/scheduler.js';
import {createApp} from '../src/app.js';
import request from 'supertest';

test('US-06: email link, one use, replacement, expiry and session revocation', async()=>{
 const pool=await setupDatabase();
 try {
 const student=await createUser(pool,{role:'mahasiswa',email:'recovery@example.test'});
 const letters=[];
 const app=createApp({createRequestPool(req){
   req.sendPasswordReset=(email,token)=>letters.push({email,token});
   return {pool,onDone(){}};
 }});
 const ask=email=>request(app).post('/api/v1/auth/forgot-password').send({email}).expect(200);
 const reset=token=>request(app).post('/api/v1/auth/reset-password').send({token,password:'NewTestOnly2026'});
 const unknown=await ask('missing@example.test');
 expect(letters).toHaveLength(0);
 expect((await ask(student.email)).body).toEqual(unknown.body);
 const first=letters[0].token;
 expect(letters[0].email).toBe(student.email);
 const saved=(await pool.query('SELECT token_hash,expires_at FROM password_resets')).rows[0];
 expect(saved.token_hash).toBe(createHash('sha256').update(first).digest('hex'));
 expect(saved.expires_at.getTime()-Date.now()).toBeGreaterThan(890000);
 await ask(student.email);
 await reset(first).expect(422);
 await pool.query('UPDATE password_resets SET expires_at=$1',[new Date(Date.now()-5000)]);
 await reset(letters[1].token).expect(422);
 await ask(student.email);
 const token=letters[2].token;
 await reset(token).expect(200);
 await reset(token).expect(422);
 await api().get('/api/v1/auth/me').set(bearer(student)).expect(401);
 await api().post('/api/v1/auth/login').send({email:student.email,password:'NewTestOnly2026'}).expect(200);
 } finally {await pool.end()}
});

test('US-06: Gmail message has trusted link and expiry, independent of event opt-in',async()=>{
 const cmds=[];
 const fake=()=>({
  readable:new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('220 ok\r\n250 ok\r\n235 ok\r\n250 ok\r\n250 ok\r\n354 ok\r\n250 ok\r\n'));c.close()}}),
  writable:new WritableStream({write(chunk){cmds.push(new TextDecoder().decode(chunk))}}),async close(){}
 });
 await sendPasswordReset({EVENTKU_GMAIL_USER:'test@gmail.com',GMAIL_APP_PASSWORD:'abcdefghijklmnop'},fake,'student@example.test','a'.repeat(64));
 const text=Buffer.from(cmds.at(-1).split('\r\n\r\n')[1],'base64').toString();
 expect(text).toContain('https://eventku-ukwms.vercel.app/atur-ulang-kata-sandi?token='+'a'.repeat(64));
 expect(text).toContain('15 menit');
 expect(cmds[3]).toContain('student@example.test');
});

test('US-14 US-31: reminder once inside 24h and automatic completion only after end',async()=>{
 const pool=await setupDatabase();
 try{
 const categoryId=await createCategory(pool);
 const org=await createOrganization(pool);
 const owner=await createUser(pool,{role:'penyelenggara',organizationId:org,email:'orga@example.test'});
 const student=await createUser(pool,{role:'mahasiswa',ukwms:true,email:'demo@example.test'});
 const {body:{eventId:id}}=await api().post('/api/v1/events').set(bearer(owner)).send(eventBody(categoryId)).expect(201);
 const start=new Date(Date.now()+23*3600000);
 await pool.query("UPDATE events SET status='disetujui',start_at=$1,end_at=$2 WHERE id=$3",[start,new Date(+start+3600000),id]);
 await api().post('/api/v1/events/'+id+'/registrations').set(bearer(student)).expect(201);
 expect(await sendReminders(new Date(+start-25*3600000))).toBe(0);
 expect(await sendReminders()).toBe(1);
 expect(await sendReminders()).toBe(0);
 expect((await pool.query("SELECT id FROM student_notifications WHERE type='pengingat'")).rows).toHaveLength(1);
 expect(await completeFinishedEvents(new Date(+start+1000))).toBe(0);
 expect(await completeFinishedEvents(new Date(+start+3600001))).toBe(1);
 expect((await pool.query('SELECT status FROM events WHERE id=$1',[id])).rows[0].status).toBe('selesai');
 } finally {await pool.end()}
});

