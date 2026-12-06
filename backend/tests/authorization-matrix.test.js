import { createHash, randomUUID } from 'node:crypto';
import { beforeAll, expect, test } from '@jest/globals';
import { api, bearer, createCategory, createOrganization, createUser, eventBody, setupDatabase } from './helpers.js';
import adminRoutes from '../src/routes/admin.js';
import assetRoutes from '../src/routes/assets.js';
import authRoutes from '../src/routes/auth.js';
import eventRoutes from '../src/routes/events.js';
import notificationRoutes from '../src/routes/notifications.js';
import organizerRoutes from '../src/routes/organizer.js';
import registrationRoutes from '../src/routes/registrations.js';
import studentRoutes from '../src/routes/student.js';
import { requireAuth } from '../src/middleware/auth.js';

const prefix = '/api/v1';
let fixture;

beforeAll(async () => {
  const db = await setupDatabase();
  const organization = await createOrganization(db);
  const otherOrganization = await createOrganization(db, { name: 'Other organization' });
  const category = await createCategory(db);
  const accounts = {};
  for (const [key, role, organizationId, ukwms] of [
    ['admin', 'admin'], ['organizer', 'penyelenggara', organization],
    ['otherOrganizer', 'penyelenggara', otherOrganization], ['student', 'mahasiswa', null, true],
    ['otherStudent', 'mahasiswa', null, false],
  ]) {
    accounts[key] = await createUser(db, { role, organizationId, ukwms, email: `${key.toLowerCase()}@scope.test` });
    expect(accounts[key].token).toBeTruthy();
  }
  async function event(status) {
    const id = randomUUID();
    const input = eventBody(category);
    await db.query(`INSERT INTO events (id, organization_id, category_id, title, description,
      start_at, end_at, location_or_link, poster_url, quota, status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`, [id, organization, category, input.title,
      input.description, input.startAt, input.endAt, input.locationOrLink, input.posterUrl, input.quota, status]);
    return id;
  }
  const published = await event('disetujui');
  const privateEvent = await event('draft');
  const editing = await event('draft');
  const submitting = await event('draft');
  const moderation = await event('menunggu_moderasi');
  const completed = await event('selesai');
  const registering = await event('disetujui');
  const registration = randomUUID();
  await db.query(`INSERT INTO registrations (id,event_id,user_id) VALUES ($1,$2,$3),($4,$5,$3)`,
    [registration, published, accounts.student.id, randomUUID(), completed]);
  const studentNotice = randomUUID();
  const organizerNotice = randomUUID();
  await db.query(`INSERT INTO student_notifications (id,user_id,event_id,title,type) VALUES ($1,$2,$3,$4,'rsvp')`,
    [studentNotice, accounts.student.id, published, 'Private student notice']);
  await db.query(`INSERT INTO organizer_notifications (id,organization_id,event_id,title,status) VALUES ($1,$2,$3,$4,'disetujui')`,
    [organizerNotice, organization, published, 'Private organizer notice']);
  await db.query(`INSERT INTO email_outbox (id,user_id,to_email,title,type) VALUES ($1,$2,$3,$4,'rsvp')`,
    [randomUUID(), accounts.student.id, accounts.student.email, 'Private demo mail']);
  fixture = { db, accounts, organization, category, published, privateEvent, editing, submitting,
    moderation, completed, registering, registration, studentNotice, organizerNotice };
});

const auth = [
  ['get', '/auth/me'], ['patch', '/auth/me/profile', () => ({ name: 'Changed test name' })],
  ['patch', '/auth/me/password', f => ({ currentPassword: f.accounts.otherStudent.password, password: randomUUID() })],
  ['post', '/auth/logout'],
];
const admin = [
  ['get', '/admin/users'], ['patch', '/admin/users/:id', () => ({ status: 'disabled' }), f => f.accounts.otherOrganizer.id],
  ['get', '/admin/statistics'], ['get', '/admin/organizations'], ['post', '/admin/organizations', () => ({ name: 'New scope organization' }), null, 201],
  ['patch', '/admin/organizations/:id', () => ({ status: 'verified' }), f => f.organization],
  ['get', '/admin/categories'], ['post', '/admin/categories', () => ({ name: 'New scope category' }), null, 201],
  ['patch', '/admin/categories/:id', () => ({ name: 'Updated scope category', isActive: true }), f => f.category],
  ['get', '/admin/events/moderation'], ['patch', '/admin/events/moderation/:id', () => ({ status: 'disetujui' }), f => f.moderation],
];
const organizer = [
  ['post', '/assets/posters', () => ({ type: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/060AAAAASUVORK5CYII=' }), null, 201],
  ['post', '/events', f => eventBody(f.category), null, 201],
  ['patch', '/events/:id/submit', null, f => f.submitting, 200, 404],
  ['get', '/events/:id', null, f => f.privateEvent, 200, 404, 404],
  ['get', '/organizer/events', null, null, 200, 'isolated'],
  ['get', '/organizer/statistics', null, null, 200, 'isolated'],
  ['get', '/organizer/events/:id', null, f => f.editing, 200, 404],
  ['patch', '/organizer/events/:id', () => ({ action: 'cancel', expectedStatus: 'draft', expectedVersion: 0 }), f => f.editing, 200, 404],
  ['get', '/organizer/events/:id/participants', null, f => f.published, 200, 404],
  ['get', '/organizer/events/:id/participants?format=csv', null, f => f.published, 200, 404],
  ['get', '/notifications/me', null, null, 200, 'isolated'],
  ['patch', '/notifications/me/:id/read', null, f => f.organizerNotice, 200, 404],
];
const student = [
  ['post', '/events/:id/registrations', null, f => f.registering, 201, 403],
  ['get', '/registrations/me', null, null, 200, 'isolated'],
  ['delete', '/registrations/:id', null, f => f.registration, 200, 404],
  ['get', '/student/notifications', null, null, 200, 'isolated'],
  ['patch', '/student/notifications/:id/read', null, f => f.studentNotice, 200, 404],
  ['get', '/student/demo-mail', null, null, 200, 'isolated'],
  ['put', '/student/notification-preferences', () => ({ emailEnabled: true })],
  ['get', '/student/notification-preferences', null, null, 200, 'isolated'],
  ['put', '/student/interests', f => ({ categoryIds: [f.category] })],
  ['get', '/student/interests', null, null, 200, 'isolated'],
  ['put', '/student/favorites/:id', null, f => f.published],
  ['get', '/student/favorites', null, null, 200, 'isolated'],
  ['get', '/student/favorites/:id', null, f => f.published, 200, 'isolated'],
  ['delete', '/student/favorites/:id', null, f => f.published],
  ['get', '/student/reviews/:id', null, f => f.completed, 200, 403],
  ['put', '/student/reviews/:id', () => ({ rating: 5, comment: 'Test review' }), f => f.completed, 200, 403],
];

const inventory = [
  ...organizer.map(row => ['organizer', 'otherOrganizer', row]),
  ...student.map(row => ['student', 'otherStudent', row]),
  ...admin.map(row => ['admin', null, row]),
  ...auth.map(row => ['otherStudent', null, row]),
];

test('inventory covers all API routes requiring a session and conditional private detail', () => {
  const routers = { admin: adminRoutes, assets: assetRoutes, auth: authRoutes, events: eventRoutes,
    notifications: notificationRoutes, organizer: organizerRoutes, registrations: registrationRoutes, student: studentRoutes };
  const protectedRoutes = new Set(['GET /events/:id']);
  for (const [mount, router] of Object.entries(routers)) {
    let requireSession = false;
    for (const layer of router.stack) {
      if (layer.handle === requireAuth) requireSession = true;
      if (!layer.route || !(requireSession || layer.route.stack.some(handler => handler.handle === requireAuth))) continue;
      const path = ('/' + mount + layer.route.path.replace(/:\w+/g, ':id')).replace(/\/$/, '');
      for (const method of Object.keys(layer.route.methods)) protectedRoutes.add(`${method.toUpperCase()} ${path}`);
    }
  }
  expect(new Set(inventory.map(([, , [method, path]]) => `${method.toUpperCase()} ${path.split('?')[0]}`)))
    .toEqual(protectedRoutes);
});

const tables = ['organizations', 'categories', 'users', 'sessions', 'password_resets', 'events',
  'registrations', 'moderation_history', 'organizer_notifications', 'organizer_notification_reads',
  'student_notifications', 'email_outbox', 'reminders_sent', 'student_interests', 'favorites', 'reviews', 'posters'];

async function stateFingerprint() {
  const fingerprint = createHash('sha256');
  for (const table of tables) {
    const { rows } = await fixture.db.query(`SELECT * FROM ${table}`);
    fingerprint.update(JSON.stringify(rows.map(item => JSON.stringify(item)).sort()));
  }
  return fingerprint.digest('hex');
}

function expectDenied(response, status) {
  expect(response.status).toBe(status);
  expect(Object.keys(response.body)).toEqual(['message']);
  expect(typeof response.body.message).toBe('string');
}

test.each(inventory.map(([role, outside, row]) => ({ role, outside, row, route: `${row[0].toUpperCase()} ${row[1]}` })))('$route', async ({ role, outside, row }) => {
  const [method, template, body, param, success = 200, scopeStatus, anonymous = 401] = row;
  const pathname = prefix + (param ? template.replace(':id', param(fixture)) : template);
  const { accounts } = fixture;
  async function send(account) {
    const request = api()[method](pathname);
    if (account) request.set(bearer(account));
    if (body) request.send(body(fixture));
    return request;
  }

  const before = await stateFingerprint();
  expectDenied(await send(), anonymous);
  if (role !== 'otherStudent') {
    for (const wrong of ['admin', 'organizer', 'student'].filter(key => key !== role)) {
      expectDenied(await send(accounts[wrong]), anonymous === 404 ? 404 : 403);
    }
  }
  if (outside && scopeStatus) {
    const response = await send(accounts[outside]);
    if (scopeStatus === 'isolated') {
      expect(response.status).toBe(200);
      if (template.endsWith('/statistics')) expect(response.body.active).toBe(0);
      else if (template === '/student/favorites/:id') expect(response.body.saved).toBe(false);
      else if (template === '/student/notification-preferences') expect(response.body.emailEnabled).toBe(false);
      else if (template === '/student/interests') expect(response.body.categoryIds).toEqual([]);
      else expect(response.body.data).toEqual([]);
    } else {
      expectDenied(response, scopeStatus);
    }
  }
  expect(await stateFingerprint()).toBe(before);
  expect((await send(accounts[role])).status).toBe(success);
});
