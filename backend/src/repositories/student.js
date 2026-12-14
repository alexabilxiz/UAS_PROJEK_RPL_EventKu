import { query, transaction } from '../db.js';
import { EVENT_SELECT } from './selects.js';

export async function notifications(userId, limit, offset) {
  const total = (await query(`SELECT COUNT(*) AS total FROM student_notifications WHERE user_id = $1`, [userId])).rows[0].total;
  const { rows } = await query(
    `SELECT * FROM student_notifications WHERE user_id = $1 ORDER BY created_at DESC, id ASC LIMIT ${limit} OFFSET ${offset}`,
    [userId],
  );
  return { rows, total };
}

export async function outbox(userId, limit, offset) {
  const total = (await query(`SELECT COUNT(*) AS total FROM email_outbox WHERE user_id = $1`, [userId])).rows[0].total;
  const { rows } = await query(
    `SELECT * FROM email_outbox WHERE user_id = $1 ORDER BY created_at DESC, id ASC LIMIT ${limit} OFFSET ${offset}`,
    [userId],
  );
  return { rows, total };
}

export async function favorites(userId, limit, offset) {
  const where = `f.user_id = $1 AND e.status IN ('disetujui', 'selesai')`;
  const total = (await query(
    `SELECT COUNT(*) AS total FROM favorites f JOIN events e ON e.id = f.event_id WHERE ${where}`, [userId],
  )).rows[0].total;
  const { rows } = await query(
    `${EVENT_SELECT} JOIN favorites f ON f.event_id = e.id WHERE ${where} ORDER BY e.start_at ASC, e.id ASC LIMIT ${limit} OFFSET ${offset}`,
    [userId],
  );
  return { rows, total };
}

export async function replaceInterests(userId, ids) {
  await transaction(async (q) => {
    await q(`DELETE FROM student_interests WHERE user_id = $1`, [userId]);
    for (const id of ids) await q(`INSERT INTO student_interests (user_id, category_id) VALUES ($1, $2)`, [userId, id.toLowerCase()]);
  });
}

export async function saveReview(userId, eventId, rating, comment) {
  const updated = await query(
    `UPDATE reviews SET rating = $1, comment = $2, updated_at = $3 WHERE user_id = $4 AND event_id = $5`,
    [rating, comment, new Date(), userId, eventId],
  );
  if (!updated.rowCount) {
    await query(
      `INSERT INTO reviews (user_id, event_id, rating, comment, updated_at) VALUES ($1, $2, $3, $4, $5)`,
      [userId, eventId, rating, comment, new Date()],
    );
  }
}

export async function saveFavorite(userId, eventId) {
  await query(`INSERT INTO favorites (user_id, event_id) VALUES ($1, $2)`, [userId, eventId])
    .catch((error) => { if (error.code !== '23505') throw error; });
}

export function markRead(id, userId) {
  return query(`UPDATE student_notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2`, [id, userId]);
}

export function setEmailEnabled(emailEnabled, userId) {
  return query(`UPDATE users SET email_enabled = $1 WHERE id = $2`, [emailEnabled, userId]);
}

export function activeInterests(userId) {
  return query(
    `SELECT i.category_id FROM student_interests i JOIN categories c ON c.id = i.category_id
     WHERE i.user_id = $1 AND c.is_active = TRUE ORDER BY c.name ASC`, [userId],
  );
}

export function listActiveCategoryIds() {
  return query(`SELECT id FROM categories WHERE is_active = TRUE`);
}

export async function isSaved(userId, eventId) {
  const { rows } = await query(
    `SELECT 1 FROM favorites WHERE user_id = $1 AND event_id = $2`, [userId, eventId],
  );
  return rows.length > 0;
}

export function findPublished(eventId) {
  return query(`SELECT 1 FROM events WHERE id = $1 AND status = 'disetujui'`, [eventId]);
}

export function removeFavorite(userId, eventId) {
  return query(`DELETE FROM favorites WHERE user_id = $1 AND event_id = $2`, [userId, eventId]);
}

export function findReviewable(eventId, userId) {
  return query(
    `SELECT e.id, e.title FROM events e JOIN registrations r ON r.event_id = e.id
     WHERE e.id = $1 AND e.status = 'selesai' AND r.user_id = $2 AND r.status = 'aktif'`,
    [eventId, userId],
  );
}

export function findReview(userId, eventId) {
  return query(`SELECT rating, comment FROM reviews WHERE user_id = $1 AND event_id = $2`, [userId, eventId]);
}
