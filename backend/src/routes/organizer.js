import { Router } from 'express';
import { transaction } from '../db.js';
import * as eventsRepo from '../repositories/events.js';
import * as organizerRepo from '../repositories/organizer.js';
import { conflict, invalid, notFound, uuidOr404, wrap } from '../lib/errors.js';
import { iso, serializeEvent } from '../lib/serializers.js';
import { pageParams } from '../lib/pagination.js';
import { parseEventInput } from '../lib/eventInput.js';
import { notifyRegistrants } from '../lib/notify.js';
import { participantsCsv } from '../lib/csv.js';
import { requireAuth, requireRole, requireVerifiedOrganization } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('penyelenggara'));

const EDITABLE = ['draft', 'menunggu_moderasi', 'disetujui', 'ditolak'];
const WIB_MS = 7 * 60 * 60 * 1000;

async function ownedEvent(req, eventId) {
  const id = uuidOr404(eventId, 'Event organisasi tidak ditemukan.');
  const { rows } = await organizerRepo.findOwned(id, req.user.organization_id);
  if (!rows.length) throw notFound('Event organisasi tidak ditemukan.');
  return rows[0];
}

router.get('/events', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const { total, rows } = await organizerRepo.listEvents(req.user.organization_id, limit, offset);
  res.json({ data: rows.map((row) => serializeEvent(row, { internal: true })), total: Number(total), page });
}));

router.get('/statistics', wrap(async (req, res) => {
  const orgId = req.user.organization_id;
  const { quotaRow, rows } = await organizerRepo.statistics(orgId);
  const days = new Map();
  for (const { registered_at: at } of rows) {
    const day = new Date(at.getTime() + WIB_MS).toISOString().slice(0, 10);
    days.set(day, (days.get(day) ?? 0) + 1);
  }
  const quota = Number(quotaRow.quota);
  res.json({
    active: rows.length,
    occupancy: quota ? Math.round((100 * Number(quotaRow.filled)) / quota) : 0,
    trend: [...days].sort(([a], [b]) => a.localeCompare(b)).map(([label, total]) => ({ label, total })),
  });
}));

router.get('/events/:eventId', wrap(async (req, res) => {
  res.json({ event: serializeEvent(await ownedEvent(req, req.params.eventId), { internal: true }) });
}));

router.patch('/events/:eventId', wrap(async (req, res) => {
  const current = await ownedEvent(req, req.params.eventId);
  requireVerifiedOrganization(req);
  const { action, expectedStatus, expectedVersion } = req.body ?? {};
  if (!['update', 'cancel'].includes(action)) throw invalid('Aksi event tidak valid.');
  if (!EDITABLE.includes(current.status) || expectedStatus !== current.status || expectedVersion !== current.version) {
    throw conflict('Event sudah berubah. Muat ulang halaman lalu coba lagi.');
  }

  if (action === 'cancel') {
    await transaction(async (q) => {
      const done = await organizerRepo.cancelEvent(q, current);
      if (!done.rowCount) throw conflict('Event sudah berubah. Muat ulang halaman lalu coba lagi.');
      await notifyRegistrants(q, current, 'event_dibatalkan');
    });
  } else {
    const fields = await parseEventInput(req.body.event, { organizationId: req.user.organization_id, current });
    if (current.reserved_seats > 0 && (fields.registrationMode === 'external' || fields.quota < current.reserved_seats)) {
      throw conflict('Kuota atau mode pendaftaran bertentangan dengan peserta aktif.');
    }
    const scheduleChanged = fields.startAt.getTime() !== current.start_at.getTime()
      || fields.endAt.getTime() !== current.end_at.getTime()
      || fields.locationOrLink !== current.location_or_link;
    const republish = current.status === 'disetujui' && scheduleChanged; // perubahan jadwal event tayang → moderasi ulang
    const nextStatus = republish ? 'menunggu_moderasi' : current.status === 'ditolak' ? 'draft' : current.status;
    await transaction(async (q) => {
      const done = await organizerRepo.updateEvent(q, current, fields, nextStatus, republish);
      if (!done.rowCount) throw conflict('Event sudah berubah. Muat ulang halaman lalu coba lagi.');
      if (republish) await notifyRegistrants(q, current, 'jadwal_berubah');
    });
  }
  const { rows } = await eventsRepo.findById(current.id);
  res.json({ event: serializeEvent(rows[0], { internal: true }) });
}));

router.get('/events/:eventId/participants', wrap(async (req, res) => {
  requireVerifiedOrganization(req);
  const event = await ownedEvent(req, req.params.eventId);
  const toRow = (row) => ({
    registrationId: row.registration_id, name: row.name, email: row.email, registeredAt: iso(row.registered_at),
  });
  if (req.query.format === 'csv') {
    const { rows } = await organizerRepo.participants(event.id);
    return res.json({ csv: participantsCsv(rows.map(toRow)) });
  }
  const { page, limit, offset } = pageParams(req.query);
  const { total, rows } = await organizerRepo.participants(event.id, { limit, offset });
  return res.json({ data: rows.map(toRow), total: Number(total), page, eventTitle: event.title });
}));

export default router;
