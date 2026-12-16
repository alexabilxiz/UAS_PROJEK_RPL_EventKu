import { afterEach, expect, jest, test } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import { errorHandler } from '../../src/middleware/errorHandler.js';

const query = jest.fn();
jest.unstable_mockModule('../../src/db.js', () => ({ query, transaction: jest.fn() }));
const { default: events } = await import('../../src/routes/events.js');
const app = express();
app.use('/api/v1/events', events);
app.use(errorHandler);

afterEach(() => {
  jest.restoreAllMocks();
  query.mockReset();
});

test('halaman di luar hasil tetap mengembalikan total katalog dan waktu kueri', async () => {
  // LEFT JOIN dengan totals menghasilkan satu baris tanpa ID pada halaman kosong.
  query.mockResolvedValueOnce({ rows: [{ id: null, total: '7' }] });
  const res = await request(app).get('/api/v1/events?page=2&limit=10').expect(200);
  expect(res.body).toEqual({ data: [], total: 7, page: 2 });
  expect(res.headers['server-timing']).toMatch(/^db;dur=\d+\.\d$/);
  expect(query).toHaveBeenCalledTimes(1);
});

test('tanggal katalog menggunakan batas awal inklusif dan akhir eksklusif di WIB', async () => {
  query.mockResolvedValueOnce({ rows: [{ id: null, total: '0' }] });
  await request(app).get('/api/v1/events?date=2026-12-31').expect(200);
  const [sql, params] = query.mock.calls[0];
  expect(params).toEqual([new Date('2026-12-30T17:00:00Z'), new Date('2026-12-31T17:00:00Z')]);
  expect(sql).toContain('e.start_at >= $1');
  expect(sql).toContain('e.start_at < $2');
});

test('filter tanggal dan rentang yang bertentangan ditolak sebelum membaca basis data', async () => {
  await request(app).get('/api/v1/events').query({
    date: '2026-12-31', from: '2026-12-31T00:00:00Z', to: '2027-01-01T00:00:00Z',
  }).expect(422);
  expect(query).not.toHaveBeenCalled();
});

test('kegagalan katalog menghubungkan respons dan log tanpa menyalin data permintaan', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  query.mockRejectedValueOnce(Object.assign(new Error('detail-internal'), { code: 'ETIMEDOUT' }));
  const res = await request(app).get('/api/v1/events?q=kata-pribadi').expect(500);
  const id = res.headers['x-incident-id'];
  expect(id).toMatch(/^[a-f0-9-]{36}$/);
  expect(log).toHaveBeenCalledTimes(1);
  expect(JSON.parse(log.mock.calls[0][0])).toMatchObject({
    incidentId: id, status: 500, module: 'events', reason: 'ETIMEDOUT',
  });
  expect(JSON.stringify([res.body, log.mock.calls])).not.toMatch(/kata-pribadi|detail-internal/);
});
