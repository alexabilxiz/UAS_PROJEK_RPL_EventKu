import { randomUUID } from 'node:crypto';
import { query } from '../db.js';

export async function listForOrganizer(organizationId, userId, limit, offset) {
  const total = (await query(
    `SELECT COUNT(*) AS total FROM organizer_notifications WHERE organization_id = $1`, [organizationId],
  )).rows[0].total;
  const { rows } = await query(
    `SELECT n.*, (r.user_id IS NOT NULL) AS is_read
     FROM organizer_notifications n
     LEFT JOIN organizer_notification_reads r ON r.notification_id = n.id AND r.user_id = $2
     WHERE n.organization_id = $1 ORDER BY n.created_at DESC, n.id ASC LIMIT ${limit} OFFSET ${offset}`,
    [organizationId, userId],
  );
  return { total, rows };
}

export async function markRead(id, userId) {
  const read = await query(
    `SELECT 1 FROM organizer_notification_reads WHERE notification_id = $1 AND user_id = $2`, [id, userId],
  );
  if (!read.rows.length) {
    await query(`INSERT INTO organizer_notification_reads (notification_id, user_id) VALUES ($1, $2)`, [id, userId])
      .catch((error) => { if (error.code !== '23505') throw error; });
  }
}

export function findOwned(id, organizationId) {
  return query(
    `SELECT id FROM organizer_notifications WHERE id = $1 AND organization_id = $2`, [id, organizationId],
  );
}

export function findRecipient(q, userId) {
  return q(
    `SELECT email, email_enabled FROM users WHERE id = $1 AND status = 'active' AND role = 'mahasiswa'`,
    [userId],
  );
}

export function insertNotification(q, id, userId, event, type, now) {
  return q(
    `INSERT INTO student_notifications (id, user_id, event_id, title, type, is_read, created_at)
     VALUES ($1, $2, $3, $4, $5, FALSE, $6)`,
    [id, userId, event.id, event.title, type, now],
  );
}

export function enqueueEmail(q, userId, email, event, type, now) {
  return q(
    `INSERT INTO email_outbox (id, user_id, to_email, title, type, created_at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), userId, email, event.title, type, now],
  );
}

export function listRegistrants(q, eventId) {
  return q(
    `SELECT user_id FROM registrations WHERE event_id = $1 AND status = 'aktif'`, [eventId],
  );
}

export function listInterested(q, categoryId) {
  return q(
    `SELECT user_id FROM student_interests WHERE category_id = $1`, [categoryId],
  );
}
