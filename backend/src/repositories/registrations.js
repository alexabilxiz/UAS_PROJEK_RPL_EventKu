import { query } from '../db.js';

export async function listForUser(userId, upcoming, limit, offset) {
  const active = `(r.status = 'aktif' AND e.status NOT IN ('selesai', 'dibatalkan') AND e.end_at > $2)`;
  const filter = upcoming ? active : `NOT ${active}`;
  const params = [userId, new Date()];
  const total = (await query(
    `SELECT COUNT(*) AS total FROM registrations r JOIN events e ON e.id = r.event_id
     WHERE r.user_id = $1 AND ${filter}`, params,
  )).rows[0].total;
  const { rows } = await query(
    `SELECT r.id AS registration_id, r.status AS registration_status,
            e.id AS event_id, e.title, e.start_at, e.end_at, e.location_or_link, e.status AS event_status
     FROM registrations r JOIN events e ON e.id = r.event_id
     WHERE r.user_id = $1 AND ${filter}
     ORDER BY e.start_at ${upcoming ? 'ASC' : 'DESC'}, r.id ASC LIMIT ${limit} OFFSET ${offset}`,
    params,
  );
  return { rows, total };
}

export function findEvent(q, eventId) {
  return q(
    `SELECT id, title, status, registration_mode, end_at FROM events WHERE id = $1`, [eventId],
  );
}

export function findRegistration(q, eventId, userId) {
  return q(
    `SELECT id, status FROM registrations WHERE event_id = $1 AND user_id = $2`, [eventId, userId],
  );
}

export function reserveSeat(q, eventId, now) {
  return q(
    `UPDATE events SET reserved_seats = reserved_seats + 1
     WHERE id = $1 AND status = 'disetujui' AND reserved_seats < quota AND end_at > $2`,
    [eventId, now],
  );
}

export function reactivate(q, now, registrationId) {
  return q(
    `UPDATE registrations SET status = 'aktif', registered_at = $1 WHERE id = $2 AND status = 'dibatalkan'`,
    [now, registrationId],
  );
}

export function insert(q, registrationId, eventId, userId, now) {
  return q(
    `INSERT INTO registrations (id, event_id, user_id, status, registered_at) VALUES ($1, $2, $3, 'aktif', $4)`,
    [registrationId, eventId, userId, now],
  );
}

export function findOwned(q, id, userId) {
  return q(
    `SELECT r.id, r.status, r.event_id, e.status AS event_status, e.start_at
     FROM registrations r JOIN events e ON e.id = r.event_id
     WHERE r.id = $1 AND r.user_id = $2`,
    [id, userId],
  );
}

export function cancel(q, id) {
  return q(
    `UPDATE registrations SET status = 'dibatalkan' WHERE id = $1 AND status = 'aktif'`, [id],
  );
}

export function releaseSeat(q, eventId) {
  return q(`UPDATE events SET reserved_seats = reserved_seats - 1 WHERE id = $1 AND reserved_seats > 0`, [eventId]);
}
