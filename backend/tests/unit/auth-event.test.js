import { randomBytes, randomUUID } from 'node:crypto';
import { beforeEach, expect, jest, test } from '@jest/globals';
import jwt from 'jsonwebtoken';
import { config } from '../../src/config.js';

const query = jest.fn();
const transaction = jest.fn();
jest.unstable_mockModule('../../src/db.js', () => ({ query, transaction }));
const { default: auth } = await import('../../src/routes/auth.js');
const { default: events } = await import('../../src/routes/events.js');
const { default: admin } = await import('../../src/routes/admin.js');
const { default: organizer } = await import('../../src/routes/organizer.js');
const { optionalAuth, requireAuth, requireRole, requireVerifiedOrganization } = await import('../../src/middleware/auth.js');
const { hashPassword } = await import('../../src/lib/password.js');
const { parseEventInput } = await import('../../src/lib/eventInput.js');

const id = randomUUID();
const org = randomUUID();
const category = randomUUID();
const jti = randomUUID();
const password = randomBytes(18).toString('hex');
const passwordHash = await hashPassword(password);
const user = { id, email: 'unit@example.test', name: 'Unit account', status: 'active', role: 'mahasiswa',
  password_hash: passwordHash, organization_id: org, organization_status: 'verified' };
const input = { title: 'Unit event', description: 'Description', categoryId: category,
  startAt: '2099-01-01T00:00:00Z', endAt: '2099-01-01T01:00:00Z', locationOrLink: 'Campus',
  posterUrl: 'https://example.test/poster.png', quota: 20 };
const event = { id, organization_id: org, category_id: category, title: input.title,
  status: 'disetujui', start_at: new Date(input.startAt), end_at: new Date(input.endAt),
  location_or_link: input.locationOrLink, quota: 20, reserved_seats: 1, version: 1, total: 1 };

beforeEach(() => {
  query.mockReset().mockResolvedValue({ rows: [], rowCount: 1 });
  transaction.mockReset().mockImplementation(work => work(query));
});

function response() {
  return { status: jest.fn().mockReturnThis(), set: jest.fn().mockReturnThis(), json: jest.fn() };
}

async function run(router, method, path, req = {}) {
  const layer = router.stack.find(item => item.route?.path === path && item.route.methods[method]);
  const res = response();
  const next = jest.fn();
  // Invoke the controller itself; middleware is tested separately and no HTTP server or database is started.
  await layer.route.stack.at(-1).handle({ query: {}, params: {}, user, jti, ...req }, res, next);
  return { res, next };
}

test('Auth rejects validation failures and normalizes successful registration', async () => {
  const invalid = await run(auth, 'post', '/register', { body: {} });
  expect(invalid.next.mock.calls[0][0].status).toBe(422);
  const valid = await run(auth, 'post', '/register', { body: { name: 'Student', email: ' STUDENT@STUDENT.UKWMS.AC.ID ', role: 'mahasiswa', password } });
  expect(valid.res.status).toHaveBeenCalledWith(201);
  expect(query.mock.calls.at(-1)[1]).toEqual(expect.arrayContaining(['student@student.ukwms.ac.id', 'active', true]));
});

test('Auth checks the organization before storing a pending organizer and rejects duplicates', async () => {
  const body = { name: 'Organizer', email: 'org@example.test', role: 'penyelenggara', password, organizationId: org };
  query.mockResolvedValueOnce({ rows: [{ id: org, status: 'verified' }] })
    .mockResolvedValueOnce({ rows: [{ exists: true }] });
  expect((await run(auth, 'post', '/register', { body })).next.mock.calls[0][0].status).toBe(409);
  query.mockResolvedValueOnce({ rows: [{ id: org, status: 'verified' }] });
  expect((await run(auth, 'post', '/register', { body })).res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'pending', organizationId: org }));
});

test('Auth login issues a session for an active account and rejects a pending account', async () => {
  const body = { email: user.email, password };
  query.mockResolvedValueOnce({ rows: [user] });
  expect((await run(auth, 'post', '/login', { body })).res.json).toHaveBeenCalledWith(expect.objectContaining({ user: expect.objectContaining({ userId: id }) }));
  expect(query.mock.calls).toEqual(expect.arrayContaining([[expect.stringContaining('INSERT INTO sessions'), expect.any(Array)]]));
  query.mockResolvedValueOnce({ rows: [{ ...user, status: 'pending' }] });
  expect((await run(auth, 'post', '/login', { body })).next.mock.calls[0][0].status).toBe(403);
});

test('Auth profile, logout, and credential updates use the session identity', async () => {
  expect((await run(auth, 'get', '/me')).res.set).toHaveBeenCalledWith('Cache-Control', 'no-store');
  query.mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [user] });
  expect((await run(auth, 'patch', '/me/profile', { body: { name: 'Updated' } })).res.json).toHaveBeenCalled();
  expect((await run(auth, 'patch', '/me/password', { body: {} })).next.mock.calls[0][0].status).toBe(422);
  expect((await run(auth, 'patch', '/me/password', { body: { currentPassword: password, password: randomUUID() } })).res.json).toHaveBeenCalled();
  await run(auth, 'post', '/logout');
  expect(query).toHaveBeenLastCalledWith(expect.stringContaining('DELETE FROM sessions'), [jti, id]);
});

test('Auth recovery stores a reset digest and consumes the valid reset record', async () => {
  query.mockResolvedValueOnce({ rows: [{ id }] });
  expect((await run(auth, 'post', '/forgot-password', { body: { email: user.email } })).res.json).toHaveBeenCalled();
  query.mockResolvedValueOnce({ rows: [{ user_id: id }] });
  expect((await run(auth, 'post', '/reset-password', { body: { token: randomBytes(32).toString('hex'), password } })).res.json).toHaveBeenCalled();
});

test('Auth middleware uses session state and rejects missing credentials and wrong role', async () => {
  const next = jest.fn();
  await requireAuth({ headers: {} }, null, next);
  expect(next.mock.calls[0][0].status).toBe(401);
  const token = jwt.sign({}, config.jwtSecret, { subject: id, jwtid: jti });
  const req = { headers: { authorization: `Bearer ${token}` } };
  query.mockResolvedValueOnce({ rows: [user] });
  await requireAuth(req, null, next);
  expect(req.user).toEqual(user);
  expect(req.jti).toBe(jti);
  await optionalAuth({ headers: {} }, null, next);
  requireRole('admin')(req, null, next);
  expect(next.mock.calls.at(-1)[0].status).toBe(403);
  expect(() => requireVerifiedOrganization({ user: { organization_status: 'pending' } })).toThrow();
});

test('Event validates schedule, category, poster ownership, and quota', async () => {
  query.mockResolvedValueOnce({ rows: [{ id: category, is_active: true }] });
  expect(await parseEventInput(input, { organizationId: org })).toMatchObject({ quota: 20, registrationMode: 'internal' });
  await expect(parseEventInput({ ...input, quota: 0, endAt: input.startAt, posterUrl: '/api/v1/assets/posters/' + id }, { organizationId: org })).rejects.toMatchObject({
    status: 422, fieldErrors: expect.objectContaining({ quota: expect.any(String), categoryId: expect.any(String), endAt: expect.any(String), posterUrl: expect.any(String) }),
  });
  query.mockResolvedValueOnce({ rows: [{ id: category, is_active: true }] });
  await expect(parseEventInput({ ...input, registrationMode: 'external', registrationUrl: 'https://example.test/register', audience: 'Students' })).resolves.toMatchObject({ quota: null });
});

test('Event catalog normalizes filters and returns totals for an empty page', async () => {
  query.mockResolvedValueOnce({ rows: [{ id: null, total: 12 }] });
  const r = await run(events, 'get', '/', { query: { page: '22', q: '  Kapal  ', category, organizer: org, date: '2099-01-01' } });
  expect(query).toHaveBeenCalledTimes(1);
  expect(query.mock.calls[0][1]).toEqual(expect.arrayContaining(['%kapal%', category, org, new Date('2098-12-31T17:00:00Z')]));
  expect(r.res.json).toHaveBeenCalledWith({ data: [], total: 12, page: 22 });
  expect((await run(events, 'get', '/', { query: { date: 'bad' } })).next.mock.calls[0][0].status).toBe(422);
});

test('Event permits public detail, persists drafts, and submits an owned draft', async () => {
  query.mockResolvedValueOnce({ rows: [event] });
  expect((await run(events, 'get', '/:eventId', { params: { eventId: id } })).res.json).toHaveBeenCalled();
  query.mockResolvedValueOnce({ rows: [{ id: category, is_active: true }] });
  expect((await run(events, 'post', '/', { body: input })).res.status).toHaveBeenCalledWith(201);
  query.mockResolvedValueOnce({ rows: [{ ...event, status: 'draft' }] });
  expect((await run(events, 'patch', '/:eventId/submit', { params: { eventId: id } })).res.json).toHaveBeenCalledWith({ status: 'menunggu_moderasi' });
});

test('Event admin reads moderation and records an approved decision', async () => {
  query.mockResolvedValueOnce({ rows: [{ total: 1 }] }).mockResolvedValueOnce({ rows: [event] });
  expect((await run(admin, 'get', '/events/moderation', { query: { scope: 'published' } })).res.json).toHaveBeenCalled();
  query.mockResolvedValueOnce({ rows: [{ ...event, status: 'menunggu_moderasi' }] });
  expect((await run(admin, 'patch', '/events/moderation/:eventId', { params: { eventId: id }, body: { status: 'disetujui' } })).res.json).toHaveBeenCalled();
  expect(query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO moderation_history'), expect.any(Array));
});

test('Event admin applies category and organization changes', async () => {
  expect((await run(admin, 'post', '/categories', { body: { name: 'Workshop' } })).res.status).toHaveBeenCalledWith(201);
  expect((await run(admin, 'post', '/organizations', { body: { name: 'Student club' } })).res.status).toHaveBeenCalledWith(201);
  query.mockResolvedValueOnce({ rows: [{ id: org }] }).mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({ rows: [{ id: org, name: 'Student club', status: 'verified' }] });
  expect((await run(admin, 'patch', '/organizations/:organizationId', { params: { organizationId: org }, body: { status: 'verified' } })).res.json).toHaveBeenCalled();
  query.mockResolvedValueOnce({ rows: [{ id: category }] });
  expect((await run(admin, 'patch', '/categories/:categoryId', { params: { categoryId: category }, body: { name: 'Workshop', isActive: false } })).res.json).toHaveBeenCalled();
});

test('Event organizer restricts scope and exports only active participants', async () => {
  expect((await run(organizer, 'get', '/events/:eventId', { params: { eventId: id } })).next.mock.calls[0][0].status).toBe(404);
  query.mockResolvedValueOnce({ rows: [event] }).mockResolvedValueOnce({ rows: [{ registration_id: id, name: 'Unit participant', email: user.email, registered_at: event.start_at }] });
  expect((await run(organizer, 'get', '/events/:eventId/participants', { params: { eventId: id }, query: { format: 'csv' } })).res.json).toHaveBeenCalledWith(expect.objectContaining({ csv: expect.stringContaining('Unit participant') }));
  expect(query.mock.calls.at(-1)[0]).toContain("r.status = 'aktif'");
});

test('Event organizer lists owned events and cancels a current revision', async () => {
  query.mockResolvedValueOnce({ rows: [{ total: 1 }] }).mockResolvedValueOnce({ rows: [event] });
  expect((await run(organizer, 'get', '/events')).res.json).toHaveBeenCalled();
  query.mockResolvedValueOnce({ rows: [event] });
  expect((await run(organizer, 'patch', '/events/:eventId', { params: { eventId: id }, body: { action: 'cancel', expectedStatus: 'disetujui', expectedVersion: 0 } })).next.mock.calls[0][0].status).toBe(409);
  query.mockResolvedValueOnce({ rows: [event] }).mockResolvedValueOnce({ rowCount: 1 })
    .mockResolvedValueOnce({ rows: [] }).mockResolvedValueOnce({ rows: [{ ...event, status: 'dibatalkan' }] });
  expect((await run(organizer, 'patch', '/events/:eventId', { params: { eventId: id }, body: { action: 'cancel', expectedStatus: 'disetujui', expectedVersion: 1 } })).res.json).toHaveBeenCalled();
});
