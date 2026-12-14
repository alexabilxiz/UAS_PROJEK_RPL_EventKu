import { expect, test } from '@jest/globals';
import { createServer } from 'node:http';
import { runWithPool } from '../src/db.js';
import { deliverPending } from '../src/lib/email.js';

const now = new Date('2026-12-14T10:00:00Z');
const env = { RESEND_API_KEY: 'fake-local', EVENTKU_MAIL_FROM: 'test@example.test', EVENTKU_MAIL_AFTER: now.toISOString() };
test('email stays disabled without sender or valid activation time', async () => {
  for (const opts of [{}, {...env, EVENTKU_MAIL_AFTER:'bad'}, {...env, EVENTKU_MAIL_FROM:''}]) {
    expect(await deliverPending(opts,now)).toBe(0);
  }
});
test('local HTTP mailbox receives one notification after retry with the same delivery key', async () => {
  const attempts=[], inbox=[], ops=[];
  let sent=false;
  const pool={connect: async()=>({
    release(){},
    async query(sql){
      ops.push(sql.split(' ')[0]);
      if(sql.startsWith('SELECT'))return {rows:sent?[]:[{id:'msg1',to_email:'a@example.test',title:'Kuliah',type:'rsvp'}]};
      if(sql.startsWith('UPDATE'))sent=true;
      return {};
    },
  })};
  const server=createServer(async(req,res)=>{
    let data='';
    for await (const b of req) data+=b;
    attempts.push(req.headers['idempotency-key']);
    if(attempts.length===1){res.writeHead(503);res.end();return}
    inbox.push(JSON.parse(data));
    res.end(JSON.stringify({id:'local-1'}));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const send=()=>runWithPool(pool,()=>deliverPending(env,now,(url,opts)=>{
      expect(url).toBe('https://api.resend.com/emails');
      return fetch('http://127.0.0.1:'+server.address().port,opts);
    }));
    await expect(send()).rejects.toThrow('belum dikonfirmasi');
    expect(ops).toContain('ROLLBACK');
    expect(sent).toBe(false);
    expect(await send()).toBe(1);
    expect(await send()).toBe(0);
    expect(attempts).toEqual(['eventku/msg1','eventku/msg1']);
    expect(inbox).toEqual([expect.objectContaining({to:['a@example.test'],text:expect.stringContaining('Kuliah')})]);
  } finally {await new Promise(resolve=>server.close(resolve))}
});
