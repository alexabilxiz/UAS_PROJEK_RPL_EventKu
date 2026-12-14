import { expect, test } from '@jest/globals';
import { gmailSubmit } from '../src/lib/gmail.js';
import { deliverPending } from '../src/lib/email.js';

const user='example@gmail.com', pass='abcd efgh ijkl mnop';
const item={id:'6c28821a-830b-4d92-b775-70f289e63428',to_email:'student@example.test',title:'Seni 🎨\r\n.\r\nBcc: hidden@example.test'};
function stub(commands,auth='235 OK',final='250 OK') {
  return (target, options) => {
    expect(target).toEqual({hostname:'smtp.gmail.com',port:465});
    expect(options.secureTransport).toBe('on');
    const lines=['220 ready','250-hello','250 AUTH PLAIN',auth,'250 sender','250 rcpt','354 go',final];
    const bytes=new TextEncoder().encode(lines.join('\r\n')+'\r\n');
    return {
      readable:new ReadableStream({start(c){c.enqueue(bytes.slice(0,5));c.enqueue(bytes.slice(5));c.close()}}),
      writable:new WritableStream({write(v){commands.push(new TextDecoder().decode(v))}}),
      async close(){commands.push('closed')},
    };
  };
}
test('Gmail uses implicit TLS, handles fragmented multiline replies and encodes content',async()=>{
  const cmds=[];
  await gmailSubmit(stub(cmds),user,pass,item,'Konfirmasi',async()=>cmds.push('reserved'));
  expect(cmds[0]).toMatch(/^EHLO /);
  expect(cmds[1]).toContain(Buffer.from('\0'+user+'\0abcdefghijklmnop').toString('base64'));
  expect(cmds[3]).toBe('RCPT TO:<student@example.test>\r\n');
  expect(cmds[5]).toBe('reserved');
  expect(cmds[6]).not.toContain('Bcc:');
  expect(cmds[6]).toMatch(/\r\n\.\r\n$/);
  expect(cmds.at(-1)).toBe('closed');
});
test('invalid address blocked before connecting',async()=>{
  await expect(gmailSubmit(null,user,pass,{...item,to_email:'bad@example.test\r\nDATA'},'Tes')).rejects.toThrow('Alamat');
});
test('Gmail authentication failure stops before envelope and hides server text',async()=>{
  const cmds=[];
  await expect(gmailSubmit(stub(cmds,'535 secret'),user,pass,item,'Tes')).rejects.toThrow(/^SMTP menolak permintaan \(535\)\.$/);
  expect(cmds).toHaveLength(3);
});
test('final response required before marking accepted',async()=>{
  await expect(gmailSubmit(stub([],'235 OK','451 error'),user,pass,item,'Tes')).rejects.toThrow('451');
});
test('no Gmail delivery or database changes without credentials',async()=>{
  expect(await deliverPending({EVENTKU_GMAIL_USER:user})).toBe(0);
});