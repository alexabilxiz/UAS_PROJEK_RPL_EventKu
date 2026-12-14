import { deliverPending } from './email.js';
import { transaction } from '../db.js';
import * as eventsRepo from '../repositories/events.js';
import { notifyStudent } from './notify.js';

const DAY_MS = 86_400_000;

/** Event tayang yang sudah lewat jam selesai berubah menjadi `selesai`. */
export async function completeFinishedEvents(now = new Date()) {
  const result = await eventsRepo.completeFinished(now);
  return result.rowCount;
}

/** Kirim pengingat H-1 satu kali per pendaftaran aktif untuk jadwal yang sama. */
export async function sendReminders(now = new Date()) {
  const horizon = new Date(now.getTime() + DAY_MS);
  const { rows } = await eventsRepo.dueReminders(now, horizon);
  for (const row of rows) {
    await transaction(async (q) => {
      await eventsRepo.recordReminder(q, row.registration_id, row.start_at);
      await notifyStudent(q, row.user_id, { id: row.id, title: row.title }, 'pengingat');
    }).catch((error) => {
      // Dua instance server bisa berebut baris yang sama; pelanggar primary key aman diabaikan.
      if (error.code !== '23505') throw error;
    });
  }
  return rows.length;
}

export async function runScheduledJobs(now = new Date(), mail = process.env) {
  await completeFinishedEvents(now);
  await sendReminders(now);
  await deliverPending(mail, now);
}

export function startScheduler(intervalMs) {
  const timer = setInterval(() => {
    runScheduledJobs().catch((error) => console.error('Scheduler gagal:', error.message));
  }, intervalMs);
  timer.unref();
  runScheduledJobs().catch((error) => console.error('Scheduler gagal:', error.message));
  return () => clearInterval(timer);
}
