import { Router } from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { config } from '../config.js';
import * as authRepo from '../repositories/auth.js';
import { conflict, forbidden, invalid, isUuid, unauthorized, wrap } from '../lib/errors.js';
import { dummyPasswordHash, hashPassword, verifyPassword } from '../lib/password.js';
import { EMAIL_PATTERN, safeHttpsUrl, text } from '../lib/validators.js';
import { serializeUser } from '../lib/serializers.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
const PUBLIC_ROLES = ['mahasiswa', 'penyelenggara'];
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 30;
const workerHits = new Map();
// Hanya inisialisasi express-rate-limit di Node.js; di Cloudflare Workers hindari setInterval global scope.
const nodeAuthLimiter = config.isWorker ? null : rateLimit({
  windowMs: RATE_WINDOW_MS,
  limit: RATE_LIMIT_MAX,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => !config.rateLimitEnabled,
  handler: (_req, res) => res.status(429).json({ message: 'Terlalu banyak percobaan. Coba lagi nanti.' }),
});

function authLimiter(req, res, next) {
  if (!config.rateLimitEnabled) return next();
  if (config.isWorker) {
    const ip = req.headers['cf-connecting-ip'] || req.ip || 'unknown';
    const now = Date.now();
    const record = workerHits.get(ip);
    if (!record || record.resetAt <= now) {
      if (workerHits.size > 2000) workerHits.clear();
      workerHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
      return next();
    }
    record.count += 1;
    if (record.count > RATE_LIMIT_MAX) {
      return res.status(429).json({ message: 'Terlalu banyak percobaan. Coba lagi nanti.' });
    }
    return next();
  }
  return nodeAuthLimiter(req, res, next);
}

const validPassword = (value) => typeof value === 'string' && value.length >= 8 && value.length <= 128;

async function issueToken(userId) {
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET wajib diisi (minimal 32 karakter) pada production.');
  }
  const jti = randomUUID();
  const expiresAt = new Date(Date.now() + config.jwtExpiresInSeconds * 1000);
  await authRepo.createSession(userId, jti, expiresAt);
  return jwt.sign({}, config.jwtSecret, {
    algorithm: 'HS256', subject: userId, jwtid: jti, expiresIn: config.jwtExpiresInSeconds,
  });
}

router.post('/register', authLimiter, wrap(async (req, res) => {
  const body = req.body ?? {};
  const name = text(body.name);
  const email = text(body.email).toLowerCase();
  const { role } = body;
  const fieldErrors = {};
  if (!name || name.length > 100) fieldErrors.name = 'Nama wajib diisi (maksimal 100 karakter).';
  if (!EMAIL_PATTERN.test(email) || email.length > 254) fieldErrors.email = 'Email tidak valid.';
  if (!validPassword(body.password)) fieldErrors.password = 'Kata sandi 8 sampai 128 karakter.';
  if (!PUBLIC_ROLES.includes(role)) fieldErrors.role = 'Pilih peran mahasiswa atau penyelenggara.';

  let organizationId = null;
  if (role === 'penyelenggara') {
    const candidate = text(String(body.organizationId ?? ''));
    if (!isUuid(candidate)) fieldErrors.organizationId = 'ID organisasi tidak valid.';
    else {
      const { rows } = await authRepo.findOrganization(candidate.toLowerCase());
      if (!rows.length || rows[0].status === 'suspended') fieldErrors.organizationId = 'Organisasi tidak ditemukan atau ditangguhkan.';
      else organizationId = rows[0].id;
    }
  }
  if (Object.keys(fieldErrors).length) throw invalid('Periksa kembali data pendaftaran Anda.', fieldErrors);

  if (await authRepo.emailExists(email)) throw conflict('Email sudah terdaftar.');

  const domain = email.split('@')[1];
  const ukwmsVerified = role === 'mahasiswa' && config.ukwmsEmailDomains.includes(domain);
  const status = role === 'penyelenggara' ? 'pending' : 'active';
  const userId = randomUUID();
  const passwordHash = await hashPassword(body.password);
  await authRepo.createUser({ userId, name, email, passwordHash, role, status, ukwmsVerified, organizationId });
  res.status(201).json({ userId, role, status, organizationId });
}));

router.post('/login', authLimiter, wrap(async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  const password = req.body?.password;
  if (!email || typeof password !== 'string' || password.length > 128) throw unauthorized('Email atau kata sandi salah.');
  const { rows } = await authRepo.findByEmail(email);
  const user = rows[0];
  const matches = await verifyPassword(password, user?.password_hash ?? dummyPasswordHash());
  if (!user || !matches) throw unauthorized('Email atau kata sandi salah.');
  if (user.status === 'pending') throw forbidden('Akun penyelenggara menunggu verifikasi admin.');
  if (user.status !== 'active') throw forbidden('Akun ini dinonaktifkan. Hubungi admin.');
  const accessToken = await issueToken(user.id);
  res.json({ accessToken, user: serializeUser(user) });
}));

router.post('/logout', requireAuth, wrap(async (req, res) => {
  await authRepo.deleteSession(req.jti, req.user.id);
  res.json({ message: 'Berhasil keluar.' });
}));

router.get('/me', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store').json(serializeUser(req.user));
});

router.patch('/me/profile', requireAuth, wrap(async (req, res) => {
  const name = text(req.body?.name);
  const rawPhoto = req.body?.photoUrl;
  const photoUrl = rawPhoto === '' || rawPhoto === undefined || rawPhoto === null ? '' : safeHttpsUrl(rawPhoto);
  const fieldErrors = {};
  if (!name || name.length > 100) fieldErrors.name = 'Nama wajib diisi (maksimal 100 karakter).';
  if (rawPhoto && !photoUrl) fieldErrors.photoUrl = 'URL foto harus HTTPS.';
  if (Object.keys(fieldErrors).length) throw invalid('Periksa nama dan URL foto HTTPS.', fieldErrors);
  await authRepo.updateProfile(name, photoUrl, req.user.id);
  const { rows } = await authRepo.findUser(req.user.id);
  res.json(serializeUser(rows[0]));
}));

router.patch('/me/password', requireAuth, wrap(async (req, res) => {
  const { currentPassword, password } = req.body ?? {};
  const currentOk = typeof currentPassword === 'string' && currentPassword.length <= 128
    && await verifyPassword(currentPassword, req.user.password_hash);
  if (!currentOk || !validPassword(password)) {
    throw invalid('Periksa kata sandi lama dan kata sandi baru.', {
      ...(!currentOk && { currentPassword: 'Kata sandi lama salah.' }),
      ...(!validPassword(password) && { password: 'Kata sandi baru 8 sampai 128 karakter.' }),
    });
  }
  const passwordHash = await hashPassword(password);
  await authRepo.changePassword(req.user.id, passwordHash, req.jti);
  res.json({ message: 'Kata sandi berhasil diubah.' });
}));

router.post('/forgot-password', authLimiter, wrap(async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw invalid('Masukkan email yang valid.', { email: 'Email tidak valid.' });
  const { rows } = await authRepo.findActiveUser(email);
  if (rows.length) {
    const token = randomBytes(32).toString('hex');
    await authRepo.replaceResetToken(rows[0].id, sha256(token), new Date(Date.now() + 15 * 60 * 1000));
    // Belum ada layanan email. Tautan hanya dicetak di log selama pengembangan.
    if (!config.isProduction && !config.isTest) {
      console.log(`[reset-password] ${email}: ${config.frontendUrl}/atur-ulang-kata-sandi?token=${token}`);
    }
  }
  // Jawaban sama untuk email terdaftar maupun tidak (mencegah enumerasi akun).
  res.json({ message: 'Jika akun tersedia, tautan pemulihan akan dikirim.' });
}));

router.post('/reset-password', authLimiter, wrap(async (req, res) => {
  const { token, password } = req.body ?? {};
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) || !validPassword(password)) {
    throw invalid('Tautan pemulihan atau kata sandi tidak valid.');
  }
  const { rows } = await authRepo.findResetToken(sha256(token), new Date());
  if (!rows.length) throw invalid('Tautan pemulihan atau kata sandi tidak valid.');
  const passwordHash = await hashPassword(password);
  await authRepo.resetPassword(rows[0].user_id, passwordHash);
  res.json({ message: 'Kata sandi berhasil diatur ulang.' });
}));

export default router;
