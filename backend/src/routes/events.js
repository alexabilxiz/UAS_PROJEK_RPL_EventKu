import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import * as eventsRepo from '../repositories/events.js';
import { conflict, forbidden, invalid, notFound, uuidOr404, wrap } from '../lib/errors.js';
import { serializeEvent } from '../lib/serializers.js';
import { pageParams } from '../lib/pagination.js';
import { isEventDate, isEventTimestamp, text } from '../lib/validators.js';
import { parseEventInput } from '../lib/eventInput.js';
import { optionalAuth, requireAuth, requireRole, requireVerifiedOrganization } from '../middleware/auth.js';
import { registerForEvent } from './registrations.js';

const router = Router();

router.get('/', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const q = text(req.query.q);
  const { category, organizer, date, from, to } = req.query;
  const hasRange = Boolean(from || to);
  if ((date && !isEventDate(date)) || (date && hasRange)
      || (hasRange && (!isEventTimestamp(from) || !isEventTimestamp(to) || Date.parse(from) >= Date.parse(to)))) {
    throw invalid('Periksa kembali tanggal dan halaman pencarian.');
  }

  const { rows, total, dbMs } = await eventsRepo.listPublished({
    q, category, organizer, date, from, to, limit, offset,
  });
  res.set('Server-Timing', `db;dur=${dbMs.toFixed(1)}`);
  res.json({ data: rows.map((row) => serializeEvent(row)), total, page });
}));

router.get('/:eventId', optionalAuth, wrap(async (req, res) => {
  const id = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  const { rows } = await eventsRepo.findById(id);
  const row = rows[0];
  const owner = req.user?.role === 'penyelenggara' && req.user.organization_id === row?.organization_id;
  if (!row || (row.status !== 'disetujui' && !owner)) throw notFound('Event tidak tersedia.');
  res.json({ event: serializeEvent(row, { internal: owner }) });
}));

router.post('/', requireAuth, requireRole('penyelenggara'), wrap(async (req, res) => {
  requireVerifiedOrganization(req);
  const fields = await parseEventInput(req.body, { organizationId: req.user.organization_id });
  const eventId = randomUUID();
  await eventsRepo.createDraft(eventId, req.user.organization_id, fields);
  res.status(201).json({ eventId, status: 'draft' });
}));

router.patch('/:eventId/submit', requireAuth, requireRole('penyelenggara'), wrap(async (req, res) => {
  const id = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  const { rows } = await eventsRepo.findForSubmission(id);
  const event = rows[0];
  if (!event || event.organization_id !== req.user.organization_id) throw notFound('Event tidak tersedia.');
  requireVerifiedOrganization(req);
  if (event.status !== 'draft') throw conflict('Status draft sudah berubah.');
  if (event.start_at.getTime() <= Date.now()) throw invalid('Jadwal draft harus diperbarui.', { startAt: 'Jadwal sudah lewat.' });
  const now = new Date();
  // Syarat status ikut di WHERE supaya dua klik bersamaan tidak mengajukan dua kali.
  const result = await eventsRepo.submitDraft(now, id);
  if (!result.rowCount) throw conflict('Status draft sudah berubah.');
  res.json({ status: 'menunggu_moderasi' });
}));

router.post('/:eventId/registrations', requireAuth, requireRole('mahasiswa'), wrap(async (req, res) => {
  const id = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  if (req.user.ukwms_verified !== true) throw forbidden('RSVP khusus mahasiswa UKWMS terverifikasi.');
  const registration = await registerForEvent(id, req.user);
  res.status(201).json(registration);
}));

export default router;
