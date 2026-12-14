import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { transaction } from '../db.js';
import * as registrationsRepo from '../repositories/registrations.js';
import { conflict, notFound, uuidOr404, wrap } from '../lib/errors.js';
import { iso } from '../lib/serializers.js';
import { pageParams } from '../lib/pagination.js';
import { events as domainEvents } from '../domainEvents.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

/**
 * RSVP atomik. Kursi diambil dengan satu UPDATE bersyarat (reserved_seats < quota), sehingga
 * pendaftar yang berebut kursi terakhir tidak bisa melewati kuota; sisanya mendapat 409.
 */
export async function registerForEvent(eventId, user) {
  return transaction(async (q) => {
    const now = new Date();
    const { rows } = await registrationsRepo.findEvent(q, eventId);
    const event = rows[0];
    if (!event || event.status !== 'disetujui') throw notFound('Event tidak tersedia.');
    if (event.registration_mode === 'external' || event.end_at.getTime() <= now.getTime()) {
      throw conflict('Pendaftaran tidak tersedia untuk event ini.');
    }

    const existing = (await registrationsRepo.findRegistration(q, eventId, user.id)).rows[0];
    if (existing?.status === 'aktif') throw conflict('Anda sudah terdaftar pada event ini.');

    // Ambil kursi lebih dulu: bila kuota penuh, belum ada yang ditulis. Bila langkah setelahnya
    // gagal (mis. dua klik bersamaan), transaksi di-rollback dan kursi kembali.
    const seat = await registrationsRepo.reserveSeat(q, eventId, now);
    if (!seat.rowCount) throw conflict('Kuota event sudah penuh.');

    let registrationId = existing?.id;
    if (existing) {
      const revived = await registrationsRepo.reactivate(q, now, registrationId);
      if (!revived.rowCount) throw conflict('Anda sudah terdaftar pada event ini.');
    } else {
      registrationId = randomUUID();
      await registrationsRepo.insert(q, registrationId, eventId, user.id, now);
    }
    await domainEvents.registered(q, { userId: user.id, event });
    return { registrationId, status: 'aktif' };
  });
}

router.get('/me', requireAuth, requireRole('mahasiswa'), wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const upcoming = req.query.scope !== 'history';
  const { rows, total } = await registrationsRepo.listForUser(req.user.id, upcoming, limit, offset);
  res.json({
    data: rows.map((row) => ({
      registrationId: row.registration_id,
      status: row.registration_status,
      event: {
        eventId: row.event_id, title: row.title, startAt: iso(row.start_at), endAt: iso(row.end_at),
        locationOrLink: row.location_or_link, status: row.event_status,
      },
    })),
    total: Number(total),
    page,
  });
}));

router.delete('/:registrationId', requireAuth, requireRole('mahasiswa'), wrap(async (req, res) => {
  const id = uuidOr404(req.params.registrationId, 'Pendaftaran tidak tersedia.');
  await transaction(async (q) => {
    const { rows } = await registrationsRepo.findOwned(q, id, req.user.id);
    const row = rows[0];
    if (!row) throw notFound('Pendaftaran tidak tersedia.');
    if (row.status !== 'aktif' || row.event_status === 'dibatalkan' || row.start_at.getTime() <= Date.now()) {
      throw conflict('Pendaftaran tidak dapat dibatalkan.');
    }
    const cancelled = await registrationsRepo.cancel(q, id);
    if (!cancelled.rowCount) throw conflict('Pendaftaran tidak dapat dibatalkan.');
    await registrationsRepo.releaseSeat(q, row.event_id);
  });
  res.json({ message: 'Pendaftaran dibatalkan.' });
}));

export default router;
