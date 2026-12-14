import { Router } from 'express';
import * as notificationsRepo from '../repositories/notifications.js';
import { notFound, uuidOr404, wrap } from '../lib/errors.js';
import { iso } from '../lib/serializers.js';
import { pageParams } from '../lib/pagination.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

// Notifikasi hasil moderasi untuk penyelenggara.
const router = Router();
router.use(requireAuth, requireRole('penyelenggara'));

router.get('/me', wrap(async (req, res) => {
  const { page, limit, offset } = pageParams(req.query);
  const { total, rows } = await notificationsRepo.listForOrganizer(req.user.organization_id, req.user.id, limit, offset);
  res.json({
    data: rows.map((row) => ({
      notificationId: row.id, eventId: row.event_id, title: row.title, status: row.status,
      reason: row.reason, createdAt: iso(row.created_at), isRead: Boolean(row.is_read),
    })),
    total: Number(total), page,
  });
}));

router.patch('/me/:notificationId/read', wrap(async (req, res) => {
  const id = uuidOr404(req.params.notificationId, 'Notifikasi tidak ditemukan.');
  const { rows } = await notificationsRepo.findOwned(id, req.user.organization_id);
  if (!rows.length) throw notFound('Notifikasi tidak ditemukan.');
  await notificationsRepo.markRead(id, req.user.id);
  res.json({ notificationId: id, isRead: true });
}));

export default router;
