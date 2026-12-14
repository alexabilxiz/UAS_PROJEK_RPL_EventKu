import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { transaction } from '../db.js';
import * as adminRepo from '../repositories/admin.js';
import { conflict, forbidden, invalid, notFound, uuidOr404, wrap } from '../lib/errors.js';
import { iso, serializeEvent } from '../lib/serializers.js';
import { pageParams } from '../lib/pagination.js';
import { notifyInterested, notifyRegistrants } from '../lib/notify.js';
import { text } from '../lib/validators.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('admin'));

const WIB_MS = 7 * 60 * 60 * 1000;
const organization = (row) => ({ organizationId: row.id, name: row.name, status: row.status });
const category = (row) => ({ categoryId: row.id, name: row.name, isActive: row.is_active });

async function paged(req, res, load, map) {
  const { page, limit, offset } = pageParams(req.query);
  const { rows, total } = await load(limit, offset);
  res.json({ data: rows.map(map), total, page });
}

/* ---------- Pengguna ---------- */
router.get('/users', wrap((req, res) => paged(req, res, adminRepo.listUsers, (row) => ({
  userId: row.id, name: row.name, email: row.email, role: row.role, status: row.status,
}))));

router.patch('/users/:userId', wrap(async (req, res) => {
  const id = uuidOr404(req.params.userId, 'Akun tidak ditemukan.');
  const { rows } = await adminRepo.findUserRole(id);
  if (!rows.length) throw notFound('Akun tidak ditemukan.');
  if (rows[0].role === 'admin') throw forbidden('Akun admin dilindungi.');
  const { status } = req.body ?? {};
  if (!['active', 'disabled'].includes(status)) throw invalid('Status akun tidak valid.', { status: 'Status tidak valid.' });
  await adminRepo.setUserStatus(id, status);
  res.json({ userId: id, status });
}));

router.get('/statistics', wrap(async (_req, res) => {
  const { users, events, registrations, categories, starts } = await adminRepo.statistics();
  const months = new Map();
  for (const { start_at: start } of starts) {
    const month = new Date(start.getTime() + WIB_MS).toISOString().slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + 1);
  }
  res.json({
    users, events, registrations, categories,
    months: [...months].sort(([a], [b]) => a.localeCompare(b)).map(([label, total]) => ({ label, total })),
  });
}));

/* ---------- Organisasi ---------- */
router.get('/organizations', wrap((req, res) => paged(req, res, adminRepo.listOrganizations, organization)));

// Frontend belum punya layar ini, tetapi organisasi harus bisa dibuat agar penyelenggara dapat mendaftar.
router.post('/organizations', wrap(async (req, res) => {
  const name = text(req.body?.name);
  if (!name || name.length > 150) throw invalid('Nama organisasi tidak valid.', { name: 'Nama wajib diisi (maksimal 150 karakter).' });
  const row = { id: randomUUID(), name, status: 'pending' };
  await adminRepo.createOrganization(row.id, name);
  res.status(201).json(organization(row));
}));

router.patch('/organizations/:organizationId', wrap(async (req, res) => {
  const id = uuidOr404(req.params.organizationId, 'Organisasi tidak ditemukan.');
  const { status } = req.body ?? {};
  const existing = await adminRepo.findOrganizationId(id);
  if (!existing.rows.length) throw notFound('Organisasi tidak ditemukan.');
  if (!['verified', 'suspended'].includes(status)) throw invalid('Status organisasi tidak valid.', { status: 'Status tidak valid.' });
  await adminRepo.setOrganizationStatus(status, id);
  const { rows } = await adminRepo.getOrganization(id);
  res.json(organization(rows[0]));
}));

/* ---------- Kategori ---------- */
router.get('/categories', wrap((req, res) => paged(req, res, adminRepo.listCategories, category)));

async function ensureUniqueName(name, exceptId) {
  const { rows } = await adminRepo.findCategoryByName(name);
  if (rows.some((row) => row.id !== exceptId)) throw conflict('Nama kategori sudah digunakan.');
}

router.post('/categories', wrap(async (req, res) => {
  const name = text(req.body?.name);
  if (!name || name.length > 80) throw invalid('Nama kategori tidak valid.', { name: 'Nama wajib diisi (maksimal 80 karakter).' });
  await ensureUniqueName(name);
  const row = { id: randomUUID(), name, is_active: true };
  await adminRepo.createCategory(row.id, name);
  res.status(201).json(category(row));
}));

router.patch('/categories/:categoryId', wrap(async (req, res) => {
  const id = uuidOr404(req.params.categoryId, 'Kategori tidak ditemukan.');
  const name = text(req.body?.name);
  const isActive = req.body?.isActive;
  if (!name || name.length > 80 || typeof isActive !== 'boolean') {
    throw invalid('Nama atau status kategori tidak valid.', { name: 'Nama atau status tidak valid.' });
  }
  const existing = await adminRepo.findCategoryId(id);
  if (!existing.rows.length) throw notFound('Kategori tidak ditemukan.');
  await ensureUniqueName(name, id);
  await adminRepo.updateCategory(name, isActive, id);
  res.json(category({ id, name, is_active: isActive }));
}));

/* ---------- Moderasi event ---------- */
router.get('/events/moderation', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const { scope } = req.query;
  if (scope === 'history') {
    const { total, rows } = await adminRepo.moderationHistory(limit, offset);
    return res.json({
      data: rows.map((row) => ({
        historyId: row.id, eventId: row.event_id, title: row.title, adminName: row.admin_name,
        status: row.status, reason: row.reason, moderatedAt: iso(row.moderated_at),
      })),
      total: Number(total), page,
    });
  }
  const { total, rows } = await adminRepo.moderationQueue(scope, limit, offset);
  return res.json({ data: rows.map((row) => serializeEvent(row, { internal: true })), total: Number(total), page });
}));

router.patch('/events/moderation/:eventId', wrap(async (req, res) => {
  const id = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  const { status } = req.body ?? {};
  const reason = text(req.body?.reason);
  if (!['disetujui', 'ditolak', 'dibatalkan'].includes(status)
      || (status !== 'disetujui' && (!reason || reason.length > 500))) {
    throw invalid('Keputusan atau alasan penolakan tidak valid.', status === 'disetujui' ? undefined : { reason: 'Alasan wajib diisi (maksimal 500 karakter).' });
  }
  const finalReason = status === 'disetujui' ? '' : reason;
  await transaction(async (q) => {
    const { rows } = await adminRepo.findEvent(q, id);
    const event = rows[0];
    if (!event) throw notFound('Event tidak tersedia.');
    const expected = status === 'dibatalkan' ? 'disetujui' : 'menunggu_moderasi';
    if (event.status !== expected) throw conflict('Status event sudah berubah.');
    if (status === 'disetujui' && event.end_at.getTime() <= Date.now()) throw conflict('Jadwal event sudah berakhir.');
    const updated = await adminRepo.moderateEvent(q, status, finalReason, id, expected);
    if (!updated.rowCount) throw conflict('Status event sudah berubah.');
    await adminRepo.recordDecision(q, event, req.user.name, status, finalReason);
    if (status === 'disetujui') await notifyInterested(q, event);
    if (status === 'dibatalkan') await notifyRegistrants(q, event, 'event_dibatalkan');
  });
  res.json({ eventId: id, status });
}));

export default router;
