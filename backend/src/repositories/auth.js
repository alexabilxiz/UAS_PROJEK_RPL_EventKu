import { query, transaction } from '../db.js';
import { USER_SELECT } from './selects.js';

export async function createSession(userId, jti, expiresAt) {
  await query(`DELETE FROM sessions WHERE user_id = $1 AND expires_at <= $2`, [userId, new Date()]);
  await query(`INSERT INTO sessions (jti, user_id, expires_at) VALUES ($1, $2, $3)`, [jti, userId, expiresAt]);
}

export async function changePassword(userId, passwordHash, jti) {
  await transaction(async (q) => {
    await q(`UPDATE users SET password_hash = $1 WHERE id = $2`, [passwordHash, userId]);
    // Perangkat lain harus login ulang; sesi yang sedang dipakai tetap hidup.
    await q(`DELETE FROM sessions WHERE user_id = $1 AND jti <> $2`, [userId, jti]);
  });
}

export async function replaceResetToken(userId, tokenHash, expiresAt) {
  await transaction(async (q) => {
    await q(`DELETE FROM password_resets WHERE user_id = $1`, [userId]);
    await q(
      `INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
      [tokenHash, userId, expiresAt],
    );
  });
}

export async function resetPassword(userId, passwordHash, tokenHash) {
  return transaction(async (q) => {
    const consumed = await q(
      'DELETE FROM password_resets WHERE user_id = $1 AND token_hash = $2 AND expires_at > $3 RETURNING user_id',
      [userId, tokenHash, new Date()],
    );
    if (!consumed.rowCount) return false;
    const updated = await q(`UPDATE users SET password_hash = $1 WHERE id = $2 AND status = 'active'`, [passwordHash, userId]);
    if (!updated.rowCount) return false;
    await q('DELETE FROM password_resets WHERE user_id = $1', [userId]);
    await q('DELETE FROM sessions WHERE user_id = $1', [userId]);
    return true;
  });
}

export function findOrganization(id) {
  return query(`SELECT id, status FROM organizations WHERE id = $1`, [id]);
}

export async function emailExists(email) {
  const { rows } = await query(`SELECT 1 FROM users WHERE email = $1`, [email]);
  return rows.length > 0;
}

export function createUser({ userId, name, email, passwordHash, role, status, ukwmsVerified, organizationId }) {
  return query(
    `INSERT INTO users (id, name, email, password_hash, role, status, ukwms_verified, organization_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [userId, name, email, passwordHash, role, status, ukwmsVerified, organizationId],
  );
}

export function findByEmail(email) {
  return query(`${USER_SELECT} WHERE u.email = $1`, [email]);
}

export function deleteSession(jti, userId) {
  return query(`DELETE FROM sessions WHERE jti = $1 AND user_id = $2`, [jti, userId]);
}

export function updateProfile(name, photoUrl, userId) {
  return query(`UPDATE users SET name = $1, photo_url = $2 WHERE id = $3`, [name, photoUrl, userId]);
}

export function findUser(userId) {
  return query(`${USER_SELECT} WHERE u.id = $1`, [userId]);
}

export function findActiveUser(email) {
  return query(`SELECT id FROM users WHERE email = $1 AND status = 'active'`, [email]);
}

export function findResetToken(tokenHash, now) {
  return query(
    `SELECT user_id FROM password_resets WHERE token_hash = $1 AND expires_at > $2`, [tokenHash, now],
  );
}

export function findSession(jti, userId, now) {
  return query(
    `${USER_SELECT} JOIN sessions s ON s.user_id = u.id
     WHERE s.jti = $1 AND u.id = $2 AND s.expires_at > $3 AND u.status = 'active'`,
    [jti, userId, now],
  );
}
