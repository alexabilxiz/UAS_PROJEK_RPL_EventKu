import { gmailSubmit } from './gmail.js';
import { deliverOne, prepareGmail, claimGmail, markGmailSent, beginGmailData } from '../repositories/mail.js';

const labels = {
  event_baru: 'Kegiatan baru', pengingat: 'Pengingat kegiatan', rsvp: 'Pendaftaran berhasil',
  jadwal_berubah: 'Perubahan jadwal', event_dibatalkan: 'Kegiatan dibatalkan',
};

// Delivery is opt-in. Never replay the demo archive or retry outside the deduplication window.
export async function deliverPending(env, now = new Date(), transport = fetch) {
  if (env.EVENTKU_GMAIL_USER) {
    if (!env.GMAIL_APP_PASSWORD || !env.smtpConnect) return 0;
    if (!/^[a-zA-Z0-9]{16}$/.test(env.GMAIL_APP_PASSWORD.replace(/ /g, '')))
      throw Error('Sandi aplikasi Gmail tidak valid.');
    await prepareGmail();
    let accepted = 0;
    for (let i = 0; i < 5; i++) {
      const item = await claimGmail(now);
      if (!item) break;
      try {
        await gmailSubmit(env.smtpConnect, env.EVENTKU_GMAIL_USER, env.GMAIL_APP_PASSWORD,
          item, labels[item.type] || 'Pemberitahuan kegiatan', () => beginGmailData(item.id));
        await markGmailSent(item.id);
        accepted++;
      } catch {
        console.error('Periksa status pengiriman Gmail untuk ID', item.id);
        break;
      }
    }
    return accepted;
  }
  const { RESEND_API_KEY: key, EVENTKU_MAIL_FROM: from, EVENTKU_MAIL_AFTER: start } = env;
  if (!key || !from || !start) return 0;
  const cutoff = Date.parse(start);
  if (!Number.isFinite(cutoff) || cutoff > now.getTime()) return 0;
  const after = new Date(Math.max(cutoff, now.getTime() - 23 * 3600000));
  async function send(item) {
    const subject = labels[item.type] || 'Pemberitahuan kegiatan';
    const response = await transport('https://api.resend.com/emails', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(5000),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json',
        'Idempotency-Key': 'eventku/' + item.id },
      body: JSON.stringify({ from, to: [item.to_email], subject: 'EventKu | ' + subject,
        text: subject + ' untuk kegiatan ' + item.title + '. Buka EventKu untuk melihat rinciannya.' }),
    });
    if (!response.ok || !(await response.json()).id) throw new Error('Pengiriman surel belum dikonfirmasi.');
  }
  let count = 0;
  while (count < 5 && await deliverOne(after, now, send)) count++;
  return count;
}
