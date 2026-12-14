import { randomUUID } from 'node:crypto';
import { query, transaction } from '../db.js';
import { EVENT_SELECT } from './selects.js';

async function paged(limit, offset, count, select) {
  const total = (await query(count)).rows[0].total;
  const { rows } = await query(`${select} LIMIT ${limit} OFFSET ${offset}`);
  return { rows, total: Number(total) };
}

export function listUsers(limit, offset) {
  return paged(limit, offset,
    `SELECT COUNT(*) AS total FROM users`,
    `SELECT id, name, email, role, status FROM users ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, created_at ASC, id ASC`,
  );
}

export function listOrganizations(limit, offset) {
  return paged(limit, offset,
    `SELECT COUNT(*) AS total FROM organizations`,
    `SELECT id, name, status FROM organizations ORDER BY created_at ASC, id ASC`,
  );
}

export function listCategories(limit, offset) {
  return paged(limit, offset,
    `SELECT COUNT(*) AS total FROM categories`,
    `SELECT id, name, is_active FROM categories ORDER BY created_at ASC, id ASC`,
  );
}

export async function setUserStatus(id, status) {
  await transaction(async (q) => {
    await q(`UPDATE users SET status = $1 WHERE id = $2`, [status, id]);
    if (status === 'disabled') await q(`DELETE FROM sessions WHERE user_id = $1`, [id]);
  });
}

export async function statistics() {
  const count = async (sql) => Number((await query(sql)).rows[0].total);
  const [users, events, registrations] = await Promise.all([
    count(`SELECT COUNT(*) AS total FROM users`),
    count(`SELECT COUNT(*) AS total FROM events`),
    count(`SELECT COUNT(*) AS total FROM registrations r JOIN events e ON e.id = r.event_id
           WHERE r.status = 'aktif' AND e.status <> 'dibatalkan'`),
  ]);
  const categories = (await query(
    `SELECT c.name AS label, COUNT(e.id) AS total FROM categories c
     LEFT JOIN events e ON e.category_id = c.id GROUP BY c.id, c.name ORDER BY c.name ASC`,
  )).rows.map((row) => ({ label: row.label, total: Number(row.total) }));
  return { users, events, registrations, categories, starts: (await query(`SELECT start_at FROM events`)).rows };
}

export async function moderationHistory(limit, offset) {
  const total = (await query(`SELECT COUNT(*) AS total FROM moderation_history`)).rows[0].total;
  const { rows } = await query(
    `SELECT * FROM moderation_history ORDER BY moderated_at DESC, id ASC LIMIT ${limit} OFFSET ${offset}`,
  );
  return { total, rows };
}

export async function moderationQueue(scope, limit, offset) {
  const status = scope === 'published' ? 'disetujui' : 'menunggu_moderasi';
  const order = scope === 'published' ? 'e.start_at ASC' : 'e.submitted_at ASC';
  const total = (await query(`SELECT COUNT(*) AS total FROM events WHERE status = $1`, [status])).rows[0].total;
  const { rows } = await query(
    `${EVENT_SELECT} WHERE e.status = $1 ORDER BY ${order}, e.id ASC LIMIT ${limit} OFFSET ${offset}`, [status],
  );
  return { total, rows };
}

export async function recordDecision(q, event, adminName, status, finalReason) {
  const now = new Date();
  await q(
    `INSERT INTO moderation_history (id, event_id, title, admin_name, status, reason, moderated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), event.id, event.title, adminName, status, finalReason, now],
  );
  await q(
    `INSERT INTO organizer_notifications (id, organization_id, event_id, title, status, reason, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), event.organization_id, event.id, event.title, status, finalReason, now],
  );
}

export function findUserRole(id) {
  return query(`SELECT id, role FROM users WHERE id = $1`, [id]);
}

export function createOrganization(id, name) {
  return query(`INSERT INTO organizations (id, name, status) VALUES ($1, $2, 'pending')`, [id, name]);
}

export function findOrganizationId(id) {
  return query(`SELECT id FROM organizations WHERE id = $1`, [id]);
}

export function setOrganizationStatus(status, id) {
  return query(`UPDATE organizations SET status = $1 WHERE id = $2`, [status, id]);
}

export function getOrganization(id) {
  return query(`SELECT id, name, status FROM organizations WHERE id = $1`, [id]);
}

export function findCategoryByName(name) {
  return query(`SELECT id FROM categories WHERE LOWER(name) = $1`, [name.toLowerCase()]);
}

export function createCategory(id, name) {
  return query(`INSERT INTO categories (id, name, is_active) VALUES ($1, $2, TRUE)`, [id, name]);
}

export function findCategoryId(id) {
  return query(`SELECT id FROM categories WHERE id = $1`, [id]);
}

export function updateCategory(name, isActive, id) {
  return query(`UPDATE categories SET name = $1, is_active = $2 WHERE id = $3`, [name, isActive, id]);
}

export function findEvent(q, id) {
  return q(`SELECT * FROM events WHERE id = $1`, [id]);
}

export function moderateEvent(q, status, finalReason, id, expected) {
  return q(
    `UPDATE events SET status = $1, rejection_reason = $2, version = version + 1 WHERE id = $3 AND status = $4`,
    [status, status === 'ditolak' ? finalReason : '', id, expected],
  );
}
