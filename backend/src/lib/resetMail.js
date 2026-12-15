import { randomUUID } from 'node:crypto';
import { gmailSubmit } from './gmail.js';

// Use the trusted application origin, never the request Host or Origin.
export async function sendPasswordReset(env, connect, email, token) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error('Token tidak valid.');
  const url = 'https://eventku-ukwms.vercel.app/atur-ulang-kata-sandi?token=' + token;
  const bodyText = [
    'Kami menerima permintaan untuk mengatur ulang kata sandi akun EventKu Anda.',
    'Buka tautan berikut dalam 15 menit. Tautan hanya dapat digunakan satu kali.',
    '', url, '', 'Jangan bagikan tautan ini. Jika Anda tidak meminta perubahan, abaikan email ini.',
  ].join('\r\n');
  await gmailSubmit(connect, env.EVENTKU_GMAIL_USER, env.GMAIL_APP_PASSWORD,
    { id: randomUUID(), to_email: email, bodyText }, 'Atur ulang kata sandi');
}
