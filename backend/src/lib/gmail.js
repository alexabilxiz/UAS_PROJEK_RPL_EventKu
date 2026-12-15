import { Buffer } from 'node:buffer';

// Gmail SMTP over implicit TLS. Never include server replies or credentials in errors.
const address = /^[a-zA-Z0-9_+.%'-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;
const b64 = s => Buffer.from(s, 'utf8').toString('base64');

export async function gmailSubmit(connect, user, password, item, subject, beforeData = async () => {}) {
  const secret = password.replace(/ /g, '');
  if (!address.test(user) || !user.endsWith('@gmail.com') || !/^[A-Za-z0-9]{16}$/.test(secret))
    throw Error('Konfigurasi Gmail tidak valid.');
  if (!address.test(item.to_email) || !/^[a-f0-9-]{36}$/i.test(item.id))
    throw Error('Alamat atau ID pesan tidak valid.');
  const socket = connect({ hostname: 'smtp.gmail.com', port: 465 }, { secureTransport: 'on' });
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';
  async function reply(expected) {
    for (let lines = 0; lines < 64; lines++) {
      while (!buffer.includes('\r\n')) {
        const { done, value } = await reader.read();
        if (done) throw Error('Koneksi SMTP terputus.');
        buffer += decoder.decode(value,{stream:true});
        if (buffer.length > 16384) throw Error('Respons SMTP terlalu besar.');
      }
      const end = buffer.indexOf('\r\n');
      const line = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      if (line.slice(0,3) !== String(expected) || !/^\d{3}(?:[ -]|$)/.test(line))
        throw Error('SMTP menolak permintaan (' + (/^\d{3}/.exec(line)?.[0] || 'invalid') + ').');
      if (line[3] !== '-') return;
    }
    throw Error('Respons SMTP terlalu panjang.');
  }
  const command = async (line, status) => {
    await writer.write(encoder.encode(line + '\r\n'));
    await reply(status);
  };
  async function submit() {
    await reply(220);
    await command('EHLO eventku-ukwms.vercel.app', 250);
    await command('AUTH PLAIN ' + b64('\0' + user + '\0' + secret), 235);
    await command('MAIL FROM:<' + user + '>', 250);
    await command('RCPT TO:<' + item.to_email + '>', 250);
    await command('DATA', 354);
    const text = item.bodyText ?? (subject + ' untuk kegiatan ' + item.title + '.\r\nLihat rincian di https://eventku-ukwms.vercel.app/');
    const message = [
      'From: EventKu <' + user + '>', 'To: <' + item.to_email + '>',
      'Date: ' + new Date().toUTCString(), 'Message-ID: <' + item.id + '@eventku-ukwms.vercel.app>',
      'Subject: =?UTF-8?B?' + b64('EventKu | ' + subject) + '?=',
      'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64', '', ...b64(text).match(/.{1,76}/g), '.',
    ];
    await beforeData();
    await command(message.join('\r\n'), 250);
  }
  let timer;
  try {
    await Promise.race([submit(), new Promise((_, reject) => {
      timer = setTimeout(() => reject(Error('Gmail SMTP timeout.')), 12000);
    })]);
  } finally {
    clearTimeout(timer);
    await socket.close().catch(() => {});
  }
}
