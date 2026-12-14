import * as notificationsRepo from '../repositories/notifications.js';
import { randomUUID } from 'node:crypto';

/** Tambah notifikasi mahasiswa; salinan email masuk outbox bila pengguna mengaktifkannya. */
export async function notifyStudent(q, userId, event, type) {
  const { rows } = await notificationsRepo.findRecipient(q, userId);
  if (!rows.length) return;
  const now = new Date();
  const id = randomUUID();
  await notificationsRepo.insertNotification(q, id, userId, event, type, now);
  if (rows[0].email_enabled) {
    await notificationsRepo.enqueueEmail(q, userId, rows[0].email, event, type, now);
  }
}

/** Kabari semua peserta aktif (jadwal berubah / event dibatalkan). */
export async function notifyRegistrants(q, event, type) {
  const { rows } = await notificationsRepo.listRegistrants(q, event.id);
  for (const row of rows) await notifyStudent(q, row.user_id, event, type);
}

/** Kabari mahasiswa yang berminat pada kategori event yang baru tayang. */
export async function notifyInterested(q, event) {
  const { rows } = await notificationsRepo.listInterested(q, event.category_id);
  for (const row of rows) await notifyStudent(q, row.user_id, event, 'event_baru');
}
