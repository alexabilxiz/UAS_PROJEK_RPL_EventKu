import { Router } from 'express';
import * as studentRepo from '../repositories/student.js';
import { forbidden, invalid, isUuid, notFound, uuidOr404, wrap } from '../lib/errors.js';
import { iso, serializeEvent } from '../lib/serializers.js';
import { pageParams } from '../lib/pagination.js';
import { text } from '../lib/validators.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth, requireRole('mahasiswa'));

/* ---------- Notifikasi ---------- */
router.get('/notifications', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const { rows, total } = await studentRepo.notifications(req.user.id, limit, offset);
  res.json({
    data: rows.map((row) => ({
      notificationId: row.id, eventId: row.event_id, title: row.title, type: row.type,
      createdAt: iso(row.created_at), isRead: row.is_read,
    })),
    total: Number(total), page,
  });
}));

router.patch('/notifications/:notificationId/read', wrap(async (req, res) => {
  const id = uuidOr404(req.params.notificationId, 'Notifikasi tidak ditemukan.');
  const result = await studentRepo.markRead(id, req.user.id);
  if (!result.rowCount) throw notFound('Notifikasi tidak ditemukan.');
  res.json({ isRead: true });
}));

// Salinan email yang "terkirim". Belum ada SMTP, jadi pesan hanya dicatat di outbox.
router.get('/demo-mail', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const { rows, total } = await studentRepo.outbox(req.user.id, limit, offset);
  res.json({
    data: rows.map((row) => ({
      notificationId: row.id, title: row.title, type: row.type, createdAt: iso(row.created_at), to: row.to_email,
    })),
    total: Number(total), page,
  });
}));

router.get('/notification-preferences', (req, res) => res.json({ emailEnabled: req.user.email_enabled === true }));

router.put('/notification-preferences', wrap(async (req, res) => {
  const { emailEnabled } = req.body ?? {};
  if (typeof emailEnabled !== 'boolean') throw invalid('Pilihan email tidak valid.', { emailEnabled: 'Harus true atau false.' });
  await studentRepo.setEmailEnabled(emailEnabled, req.user.id);
  res.json({ emailEnabled });
}));

/* ---------- Minat kategori ---------- */
async function activeInterests(userId) {
  const { rows } = await studentRepo.activeInterests(userId);
  return rows.map((row) => row.category_id);
}

router.get('/interests', wrap(async (req, res) => res.json({ categoryIds: await activeInterests(req.user.id) })));

router.put('/interests', wrap(async (req, res) => {
  const { categoryIds } = req.body ?? {};
  const ids = Array.isArray(categoryIds) ? [...new Set(categoryIds)] : null;
  if (!ids || ids.length > 100 || !ids.every(isUuid)) throw invalid('Pilih kategori yang aktif.', { categoryIds: 'Kategori tidak valid.' });
  if (ids.length) {
    const { rows } = await studentRepo.listActiveCategoryIds();
    const active = new Set(rows.map((row) => row.id));
    if (!ids.every((id) => active.has(id.toLowerCase()))) throw invalid('Pilih kategori yang aktif.', { categoryIds: 'Kategori tidak aktif.' });
  }
  await studentRepo.replaceInterests(req.user.id, ids);
  res.json({ categoryIds: await activeInterests(req.user.id) });
}));

/* ---------- Favorit ---------- */
router.get('/favorites', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const { rows, total } = await studentRepo.favorites(req.user.id, limit, offset);
  res.json({ data: rows.map((row) => serializeEvent(row)), total: Number(total), page });
}));

router.get('/favorites/:eventId', wrap(async (req, res) => {
  const eventId = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  res.json({ saved: await studentRepo.isSaved(req.user.id, eventId) });
}));

router.put('/favorites/:eventId', wrap(async (req, res) => {
  const eventId = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  const { rows } = await studentRepo.findPublished(eventId);
  if (!rows.length) throw notFound('Event tidak tersedia.');
  if (!(await studentRepo.isSaved(req.user.id, eventId))) {
    await studentRepo.saveFavorite(req.user.id, eventId);
  }
  res.json({ saved: true });
}));

router.delete('/favorites/:eventId', wrap(async (req, res) => {
  const eventId = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  await studentRepo.removeFavorite(req.user.id, eventId);
  res.json({ saved: false });
}));

/* ---------- Ulasan ---------- */
async function reviewableEvent(userId, eventId) {
  const { rows } = await studentRepo.findReviewable(eventId, userId);
  if (!rows.length) throw forbidden('Ulasan tersedia untuk peserta event yang sudah selesai.');
  return rows[0];
}

async function readReview(userId, event) {
  const { rows } = await studentRepo.findReview(userId, event.id);
  return { title: event.title, review: rows[0] ? { rating: rows[0].rating, comment: rows[0].comment } : null };
}

router.get('/reviews/:eventId', wrap(async (req, res) => {
  const eventId = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  res.json(await readReview(req.user.id, await reviewableEvent(req.user.id, eventId)));
}));

router.put('/reviews/:eventId', wrap(async (req, res) => {
  const eventId = uuidOr404(req.params.eventId, 'Event tidak tersedia.');
  const event = await reviewableEvent(req.user.id, eventId);
  const { rating } = req.body ?? {};
  const comment = text(req.body?.comment);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !comment || comment.length > 1000) {
    throw invalid('Beri rating 1 sampai 5 dan isi ulasan hingga 1000 karakter.');
  }
  await studentRepo.saveReview(req.user.id, eventId, rating, comment);
  res.json(await readReview(req.user.id, event));
}));

export default router;
