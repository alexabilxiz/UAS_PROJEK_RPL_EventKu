import { randomUUID } from 'node:crypto';
import { expect, jest, test, beforeEach } from '@jest/globals';
import jwt from 'jsonwebtoken';
import express from 'express';
import request from 'supertest';
import { config } from '../../src/config.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';

const query = jest.fn();
jest.unstable_mockModule('../../src/db.js', () => ({ query, transaction: jest.fn() }));
const { requireAuth } = await import('../../src/middleware/auth.js');
const { parseEventInput } = await import('../../src/lib/eventInput.js');
const id = randomUUID();
const user = { id: randomUUID(), organization_id: randomUUID() };
const app = express();
app.use((req, res, next) => { req.user = user; next(); });
jest.unstable_mockModule('../../src/middleware/auth.js', () => ({
  requireAuth: (req, res, next) => next(),
  requireVerifiedOrganization: (req, res, next) => next(),
  requireRole: () => (req, res, next) => next(),
}));
for (const name of ['categories', 'assets', 'student', 'notifications', 'registrations']) {
  const router = (await import('../../src/routes/' + name + '.js')).default;
  app.use('/api/v1/' + name, router);
}
app.use(errorHandler);
beforeEach(() => query.mockReset());

test('MOD-03 categories maps active rows without a database', async () => {
  query.mockResolvedValueOnce({ rows: [{ id, name: 'Seminar' }] });
  await request(app).get('/api/v1/categories').expect(200, { data: [{ categoryId: id, name: 'Seminar', isActive: true }] });
});
test('MOD-03 assets decodes a mocked poster', async () => {
  query.mockResolvedValueOnce({ rows: [{ content_type: 'image/png', data: 'YWJj' }] });
  const result = await request(app).get('/api/v1/assets/posters/' + id).expect(200);
  expect(result.body.toString()).toBe('abc');
});
test('MOD-03 student checks the current account favorite', async () => {
  query.mockResolvedValueOnce({ rows: [{}] });
  await request(app).get('/api/v1/student/favorites/' + id).expect(200, { saved: true });
  expect(query.mock.calls[0][1]).toEqual([user.id, id]);
});
test('MOD-03 registrations maps active registrations', async () => {
  query.mockResolvedValueOnce({ rows: [{ total: 1 }] }).mockResolvedValueOnce({
    rows: [{ registration_id: id, registration_status: 'aktif', event_id: id }],
  });
  const { body } = await request(app).get('/api/v1/registrations/me').expect(200);
  expect(body.data[0]).toMatchObject({ status: 'aktif', event: { eventId: id } });
});
test('MOD-03 notifications scopes organizer inbox and read state', async () => {
  query.mockResolvedValueOnce({ rows: [{ total: 1 }] }).mockResolvedValueOnce({
    rows: [{ id, is_read: true }],
  });
  const { body } = await request(app).get('/api/v1/notifications/me').expect(200);
  expect(body.data[0]).toMatchObject({ notificationId: id, isRead: true });
  expect(query.mock.calls[1][1]).toContain(user.organization_id);
});
test('SEC-02 expired JWT stops before session lookup', async () => {
  const token = jwt.sign({}, config.jwtSecret, { subject: user.id, jwtid: id, expiresIn: -10 });
  const next = jest.fn();
  await requireAuth({ headers: { authorization: 'Bearer ' + token } }, {}, next);
  expect(next.mock.calls[0][0].status).toBe(401);
  expect(query).not.toHaveBeenCalled();
});
test('REL-03 category database outage propagates separately from invalid input', async () => {
  await expect(parseEventInput({ categoryId: 'not-a-uuid' })).rejects.toMatchObject({ status: 422 });
  expect(query).not.toHaveBeenCalled();
  const err = new Error('test outage');
  query.mockRejectedValueOnce(err);
  await expect(parseEventInput({ categoryId: id })).rejects.toBe(err);
});
test.each(['ETIMEDOUT', 'ECONNRESET', 'untrusted-value'])('REL-03 safe incident log for %s', async code => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    query.mockRejectedValueOnce(Object.assign(new Error('private-value'), { code }));
    const response = await request(app).get('/api/v1/categories?name=private-value').expect(500);
    expect(response.body).toEqual({ message: 'Terjadi kesalahan pada server.' });
    expect(spy).toHaveBeenCalledTimes(1);
    const text = spy.mock.calls[0][0];
    expect(text).not.toMatch(/private-value|untrusted-value/);
    expect(JSON.parse(text)).toMatchObject({ status: 500, module: 'categories', incidentId: response.headers['x-incident-id'],
      reason: code === 'untrusted-value' ? 'INTERNAL_ERROR' : code });
    expect(response.headers['x-incident-id']).toMatch(/^[a-f0-9-]{36}$/);
  } finally { spy.mockRestore(); }
});
