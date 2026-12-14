import { query } from '../db.js';
import { EVENT_SELECT } from './selects.js';

export async function listEvents(organizationId, limit, offset) {
  const total = (await query(`SELECT COUNT(*) AS total FROM events WHERE organization_id = $1`, [organizationId])).rows[0].total;
  const { rows } = await query(
    `${EVENT_SELECT} WHERE e.organization_id = $1 ORDER BY e.created_at DESC, e.id ASC LIMIT ${limit} OFFSET ${offset}`,
    [organizationId],
  );
  return { total, rows };
}

export async function statistics(orgId) {
  const quotaRow = (await query(
    `SELECT COALESCE(SUM(quota), 0) AS quota, COALESCE(SUM(reserved_seats), 0) AS filled
     FROM events WHERE organization_id = $1 AND registration_mode = 'internal' AND status IN ('disetujui', 'selesai')`,
    [orgId],
  )).rows[0];
  const { rows } = await query(
    `SELECT r.registered_at FROM registrations r JOIN events e ON e.id = r.event_id
     WHERE e.organization_id = $1 AND e.registration_mode = 'internal' AND e.status <> 'dibatalkan' AND r.status = 'aktif'`,
    [orgId],
  );
  return { quotaRow, rows };
}

export async function participants(eventId, pagination) {
  const base = `FROM registrations r JOIN users u ON u.id = r.user_id WHERE r.event_id = $1 AND r.status = 'aktif'`;
  const select = `SELECT r.id AS registration_id, r.registered_at, u.name, u.email ${base} ORDER BY r.registered_at ASC, r.id ASC`;
  if (!pagination) return query(select, [eventId]);
  const { limit, offset } = pagination;
  const total = (await query(`SELECT COUNT(*) AS total ${base}`, [eventId])).rows[0].total;
  const { rows } = await query(`${select} LIMIT ${limit} OFFSET ${offset}`, [eventId]);
  return { rows, total };
}

export function findOwned(id, organizationId) {
  return query(`${EVENT_SELECT} WHERE e.id = $1 AND e.organization_id = $2`, [id, organizationId]);
}

export function cancelEvent(q, current) {
  return q(
    `UPDATE events SET status = 'dibatalkan', version = version + 1 WHERE id = $1 AND status = $2 AND version = $3`,
    [current.id, current.status, current.version],
  );
}

export function updateEvent(q, current, fields, nextStatus, republish) {
  return q(
    `UPDATE events SET category_id = $1, title = $2, description = $3, start_at = $4, end_at = $5,
       location_or_link = $6, poster_url = $7, registration_mode = $8, audience = $9, registration_url = $10,
       quota = $11, status = $12, submitted_at = $13, rejection_reason = $14, version = version + 1
     WHERE id = $15 AND status = $16 AND version = $17`,
    [fields.categoryId, fields.title, fields.description, fields.startAt, fields.endAt, fields.locationOrLink,
      fields.posterUrl, fields.registrationMode, fields.audience, fields.registrationUrl, fields.quota,
      nextStatus, republish ? new Date() : current.submitted_at,
      nextStatus === 'draft' ? '' : current.rejection_reason, current.id, current.status, current.version],
  );
}
