import { randomUUID } from 'node:crypto';
import { query } from '../db.js';
import { isUuid } from '../lib/errors.js';
import { EVENT_SELECT } from './selects.js';

const WIB_OFFSET = '+07:00';

export async function listPublished({ q, category, organizer, date, from, to, limit, offset }) {
  const where = [`e.status = 'disetujui'`];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replace('?', `$${params.length}`)); };
  if (q) {
    const pattern = `%${q.toLowerCase().replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
    params.push(pattern);
    where.push(`(LOWER(e.title) LIKE $${params.length} OR LOWER(e.description) LIKE $${params.length})`);
  }
  // Filter dengan ID yang bukan UUID pasti tidak cocok; hasilnya kosong, bukan error.
  if (category) add('e.category_id = ?', isUuid(category) ? category : randomUUID());
  if (organizer) add('e.organization_id = ?', isUuid(organizer) ? organizer : randomUUID());
  if (date) {
    const start = new Date(`${date}T00:00:00${WIB_OFFSET}`);
    add('e.start_at >= ?', start);
    add('e.start_at < ?', new Date(start.getTime() + 86_400_000));
  }
  if (from) add('e.start_at >= ?', new Date(from));
  if (to) add('e.start_at < ?', new Date(to));

  const clause = where.join(' AND ');
  // Ambil hanya kolom publik yang dipakai serializeEvent.
  const fields = `e.id, e.title, e.description, e.category_id, e.organization_id,
    e.start_at, e.end_at, e.location_or_link, e.poster_url, e.registration_mode,
    e.audience, e.registration_url, e.quota, e.reserved_seats, e.status`;
  const sql = `WITH page_events AS (
       SELECT ${fields} FROM events e WHERE ${clause}
       ORDER BY e.start_at ASC, e.id ASC LIMIT ${limit} OFFSET ${offset}
     ), totals AS (
       SELECT COUNT(*) AS total FROM events e WHERE ${clause}
     )
     SELECT e.*, c.name AS category_name, o.name AS organization_name, totals.total
     FROM totals
     LEFT JOIN page_events e ON TRUE
     LEFT JOIN categories c ON c.id = e.category_id
     LEFT JOIN organizations o ON o.id = e.organization_id
     ORDER BY e.start_at ASC, e.id ASC`;
  const started = performance.now();
  const { rows } = await query(sql, params);
  return { rows: rows[0].id == null ? [] : rows, total: Number(rows[0].total), dbMs: performance.now() - started };
}

export function findById(id) {
  return query(`${EVENT_SELECT} WHERE e.id = $1`, [id]);
}

export function createDraft(eventId, organizationId, fields) {
  return query(
    `INSERT INTO events (id, organization_id, category_id, title, description, start_at, end_at, location_or_link,
       poster_url, registration_mode, audience, registration_url, quota, reserved_seats, status, version)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,0,'draft',0)`,
    [eventId, organizationId, fields.categoryId, fields.title, fields.description, fields.startAt,
      fields.endAt, fields.locationOrLink, fields.posterUrl, fields.registrationMode, fields.audience,
      fields.registrationUrl, fields.quota],
  );
}

export function findForSubmission(id) {
  return query(`SELECT * FROM events WHERE id = $1`, [id]);
}

export function submitDraft(now, id) {
  return query(
    `UPDATE events SET status = 'menunggu_moderasi', submitted_at = $1, version = version + 1
     WHERE id = $2 AND status = 'draft'`,
    [now, id],
  );
}

export function completeFinished(now) {
  return query(
    `UPDATE events SET status = 'selesai' WHERE status = 'disetujui' AND end_at <= $1`, [now],
  );
}

export function dueReminders(now, horizon) {
  return query(
    `SELECT r.id AS registration_id, r.user_id, e.id, e.title, e.start_at
     FROM registrations r
     JOIN events e ON e.id = r.event_id
     LEFT JOIN reminders_sent s ON s.registration_id = r.id AND s.start_at = e.start_at
     WHERE r.status = 'aktif' AND e.status = 'disetujui' AND e.start_at > $1 AND e.start_at <= $2
       AND s.registration_id IS NULL`,
    [now, horizon],
  );
}

export function recordReminder(q, registrationId, startAt) {
  return q(`INSERT INTO reminders_sent (registration_id, start_at) VALUES ($1, $2)`, [registrationId, startAt]);
}
