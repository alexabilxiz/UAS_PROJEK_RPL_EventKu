import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';
import { setupDatabase, api, createUser, createOrganization, createCategory, bearer, eventBody } from './helpers.js';
import { createSubject } from '../src/lib/subject.js';

let pool, admin, organizer, student, category;
const url = '/api/v1';
beforeAll(async () => {
  pool = await setupDatabase();
  category = await createCategory(pool);
  admin = await createUser(pool, { role: 'admin', email: 'qa-admin@example.test' });
  student = await createUser(pool, { role: 'mahasiswa', email: 'qa-student@example.test', ukwms: true });
  organizer = await createUser(pool, { role: 'penyelenggara', email: 'qa-org@example.test', organizationId: await createOrganization(pool) });
});
afterAll(async () => { await pool.end(); });

test('NFR-MOD-04: observers share transaction, await sequentially and unsubscribe', async () => {
  const subject = createSubject();
  const q = {};
  const seen = [];
  const remove = subject.subscribe(async (tx, n) => {
    expect(tx).toBe(q);
    await Promise.resolve();
    seen.push(n);
  });
  subject.subscribe((tx, n) => seen.push(10 * n));
  await subject.publish(q, 1);
  remove();
  await subject.publish(q, 2);
  expect(seen).toEqual([1, 10, 20]);
});

test('NFR-MOD-04: observer failure reaches transaction caller', async () => {
  const subject = createSubject();
  subject.subscribe(async () => { throw new Error('observer failed'); });
  await expect(subject.publish({}, {})).rejects.toThrow('observer failed');
});

test('FR-EVT-02: poster at 2 MiB accepted, one extra byte and bad signature rejected', async () => {
  const bytes = Buffer.alloc(2 * 1024 * 1024 + 1);
  Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/060AAAAASUVORK5CYII=', 'base64').copy(bytes);
  const post = (buf) => api().post(url+'/assets/posters').set(bearer(organizer)).send({ type: 'image/png', data: buf.toString('base64') });
  await post(bytes.subarray(0, -1)).expect(201);
  await post(bytes).expect(422);
  await post(Buffer.from('no image')).expect(422);
});

test('FR-ADM-01: create, rename and deactivate a category', async () => {
  const path = url+'/admin/categories';
  const { body } = await api().post(path).set(bearer(admin)).send({ name: 'Desain' }).expect(201);
  await api().patch(path+'/'+body.categoryId).set(bearer(admin)).send({ name: 'Desain web', isActive: false }).expect(200);
  const list = await api().get(path).set(bearer(admin)).expect(200);
  expect(list.body.data).toContainEqual({ categoryId: body.categoryId, name: 'Desain web', isActive: false });
});

test('FR-ADM-02: verify and suspend an organization', async () => {
  const path = url+'/admin/organizations';
  const { body } = await api().post(path).set(bearer(admin)).send({ name: 'Klub Uji' }).expect(201);
  for (const status of ['verified','suspended']) {
    const result = await api().patch(path+'/'+body.organizationId).set(bearer(admin)).send({ status }).expect(200);
    expect(result.body.status).toBe(status);
  }
});

test('FR-EVT-03 FR-MOD-03 FR-SRC-01 FR-SRC-04: six statuses, paginated catalog, calendar range and public detail', async () => {
  const path = url+'/events';
  const visible = [];
  for (const [i,status] of ['draft','menunggu_moderasi','ditolak','selesai','dibatalkan','disetujui','disetujui'].entries()) {
    const startAt = new Date(Date.UTC(2098, 3, 20-i)).toISOString();
    const endAt = new Date(Date.parse(startAt)+3600000).toISOString();
    const { body } = await api().post(path).set(bearer(organizer)).send(eventBody(category,{startAt,endAt,title:'Audit Kalender '+i})).expect(201);
    const id = body.eventId;
    await pool.query('UPDATE events SET status=$1 WHERE id=$2',[status,id]);
    if (status === 'disetujui') visible.unshift(id);
    const detail = await api().get(path+'/'+id).expect(status==='disetujui'?200:404);
    if (status==='disetujui') expect(detail.body.event.availableSeats).toBe(2);
  }
  for (const page of [1,2]) {
    const {body} = await api().get(path).query({ q:'Audit Kalender', page, limit:1 }).expect(200);
    expect(body.total).toBe(2);
    expect(body.data[0].eventId).toBe(visible[page-1]);
  }
  const list = await api().get(path).query({ from:'2098-04-01T00:00:00.000Z',to:'2098-05-01T00:00:00.000Z' }).expect(200);
  expect(list.body.data.map(e=>e.eventId)).toEqual(visible);
});

test('FR-MOD-01 FR-MOD-04 FR-NTF-01 FR-NTF-04: publish once, notify and mark read', async () => {
  const path = url+'/student/interests';
  await api().put(path).set(bearer(student)).send({categoryIds:[category]}).expect(200);
  expect((await api().get(path).set(bearer(student))).body.categoryIds).toEqual([category]);
  const {body:{eventId}} = await api().post(url+'/events').set(bearer(organizer)).send(eventBody(category)).expect(201);
  await api().patch(url+'/events/'+eventId+'/submit').set(bearer(organizer)).expect(200);
  const queue = url+'/admin/events/moderation';
  expect((await api().get(queue).set(bearer(admin))).body.data.some(e=>e.eventId===eventId)).toBe(true);
  const approve = () => api().patch(queue+'/'+eventId).set(bearer(admin)).send({status:'disetujui'});
  await approve().expect(200);
  await approve().expect(409);
  const notices = url+'/student/notifications';
  const find = async () => (await api().get(notices).set(bearer(student))).body.data.filter(n=>n.eventId===eventId);
  const messages = await find();
  expect(messages).toHaveLength(1);
  expect(messages[0].isRead).toBe(false);
  await api().patch(notices+'/'+messages[0].notificationId+'/read').set(bearer(student)).expect(200);
  expect((await find())[0].isRead).toBe(true);
  const inbox = await api().get(url+'/notifications/me').set(bearer(organizer)).expect(200);
  expect(inbox.body.data.some(n=>n.eventId===eventId)).toBe(true);
});

describe('TC-12 FR-SRC-03: combined filter category + date range + organizer', () => {
  let targetId, otherCategory, otherOrgId, targetOrgId;
  const from = '2098-06-10T00:00:00.000Z';
  const to = '2098-06-12T00:00:00.000Z';
  const outsideFrom = '2098-06-15T00:00:00.000Z';
  const outsideTo = '2098-06-16T00:00:00.000Z';

  beforeAll(async () => {
    otherCategory = await createCategory(pool, 'Kategori Pembanding TC12');
    otherOrgId = await createOrganization(pool, 'Organisasi Pembanding TC12');
    const orgRow = await pool.query('SELECT organization_id FROM users WHERE email = $1', ['qa-org@example.test']);
    targetOrgId = orgRow.rows[0].organization_id;

    const { body } = await api().post(url+'/events').set(bearer(organizer)).send(eventBody(category, {
      title: 'Seminar Gabungan TC12',
      startAt: '2098-06-11T03:00:00.000Z',
      endAt: '2098-06-11T05:00:00.000Z',
    })).expect(201);
    targetId = body.eventId;
    await pool.query("UPDATE events SET status='disetujui' WHERE id=$1", [targetId]);
  });

  test('returns matching approved event when category, date range, and organizer all match', async () => {
    const { body } = await api().get(url+'/events').query({
      category, from, to, organizer: targetOrgId,
    }).expect(200);
    expect(body.total).toBe(1);
    expect(body.data.map((e) => e.eventId)).toEqual([targetId]);
  });

  test('returns empty list when category is changed while date range and organizer match', async () => {
    const { body } = await api().get(url+'/events').query({
      category: otherCategory, from, to, organizer: targetOrgId,
    }).expect(200);
    expect(body.total).toBe(0);
    expect(body.data).toEqual([]);
  });

  test('returns empty list when date range is changed while category and organizer match', async () => {
    const { body } = await api().get(url+'/events').query({
      category, from: outsideFrom, to: outsideTo, organizer: targetOrgId,
    }).expect(200);
    expect(body.total).toBe(0);
    expect(body.data).toEqual([]);
  });

  test('returns empty list when organizer is changed while category and date range match', async () => {
    const { body } = await api().get(url+'/events').query({
      category, from, to, organizer: otherOrgId,
    }).expect(200);
    expect(body.total).toBe(0);
    expect(body.data).toEqual([]);
  });
});
