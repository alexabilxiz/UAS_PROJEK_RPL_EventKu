import { HttpError } from '../lib/errors.js';
import { randomUUID } from 'node:crypto';

export function notFoundHandler(_req, res) {
  res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return res.status(error.status).json({
      message: error.message,
      ...(error.fieldErrors && { fieldErrors: error.fieldErrors }),
    });
  }
  // Kesalahan body-parser: JSON rusak atau terlalu besar.
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Body JSON tidak valid.' });
  if (error?.type === 'entity.too.large') return res.status(413).json({ message: 'Payload terlalu besar.' });
  // Pelanggaran unique (mis. email dobel akibat dua request bersamaan).
  if (error?.code === '23505') return res.status(409).json({ message: 'Data sudah ada.' });
  // Log only server-generated identifiers and route templates, never request data.
  const incidentId = randomUUID();
  console.error(JSON.stringify({
    at: new Date().toISOString(), incidentId, status: 500, method: req.method,
    route: req.route?.path ?? 'middleware',
    module: req.originalUrl?.match(/^\/api\/v1\/(admin|assets|auth|categories|events|notifications|organizer|registrations|student)(?=[/?]|$)/)?.[1] || 'api',
    reason: ['ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET', '53300', '57P01'].includes(error?.code)
      ? error.code : 'INTERNAL_ERROR',
  }));
  res.set('X-Incident-Id', incidentId);
  return res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
}
