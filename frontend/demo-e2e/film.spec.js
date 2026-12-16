import { test, expect } from '@playwright/test';
import fs from 'node:fs';
const out = process.env.FILM;
test('alur presentasi EventKu', async ({ browser, request }) => {
  const pages = [];
  for (const role of ['mahasiswa', 'penyelenggara', 'admin']) {
    const p = await browser.newPage({
      baseURL: 'http://127.0.0.1:4191',
      viewport: { width: 1440, height: 810 },
    });
    pages.push(p);
    await p.goto('/login');
    await p.getByLabel('Email').fill(role + '@demo.test');
    await p.locator('#password').fill('EventKuDemo123!');
    await p.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(p.getByRole('heading', { name: 'Beranda akun' })).toBeVisible();
  }
  const [s, o, a] = pages;
  const snap = async (p, i) => {
    await p.waitForLoadState('networkidle');
    if (out) await p.screenshot({ animations: 'disabled', path: out + '/' + i + '.png' });
  };
  const count = async (n) => expect((await (await request.get('/api/v1/events')).json()).total).toBe(n);
  const seats = async (n) =>
    expect((await (await request.get('/api/v1/events/demo-event-1')).json()).event.reservedSeats).toBe(
      n,
    );
  await s.goto('/events');
  await count(10);
  await snap(s, 1);
  await s.goto('/events/demo-event-1');
  await seats(7);
  const join = s.getByRole('button', { name: 'Daftar Event', exact: true });
  await join.scrollIntoViewIfNeeded();
  await snap(s, 2);
  await join.click();
  await expect(s.getByText('Pendaftaran berhasil.', { exact: true })).toBeVisible();
  await seats(8);
  await s.reload();
  await expect(s.getByText('8 / 8 terdaftar')).toBeVisible();
  await s.waitForLoadState('networkidle');
  await s.evaluate(() => window.scrollTo(0, 160));
  await snap(s, 3);
  await o.goto('/penyelenggara/event/demo-event-1/peserta');
  await snap(o, 4);
  const [dl] = await Promise.all([
    o.waitForEvent('download'),
    o.getByText('Unduh CSV', { exact: true }).click(),
  ]);
  const csv = fs.readFileSync(await dl.path(), 'utf8');
  expect(csv.trim().split(/\r?\n/)).toHaveLength(9);
  expect(csv).toContain('mahasiswa@demo.test');
  await snap(o, 5);
  await s.goto('/mahasiswa/pendaftaran');
  const reg = s.getByRole('listitem').filter({ hasText: 'Workshop Desain Produk' });
  await reg.getByRole('button', { name: /Batalkan/ }).click();
  await snap(s, 6);
  await reg.getByRole('button', { name: /Ya, batalkan/ }).click();
  await seats(7);
  await o.reload();
  await snap(o, 7);
  await a.goto('/admin/moderasi');
  const row = a.getByRole('listitem').filter({ hasText: 'Workshop Presentasi Efektif' });
  await snap(a, 8);
  await row.getByRole('button', { name: 'Setujui', exact: true }).click();
  await snap(a, 9);
  await row.getByRole('button', { name: 'Setujui dan publikasikan' }).click();
  await expect(row).toHaveCount(0);
  await count(11);
  await s.goto('/events');
  await s.getByLabel('Cari event', { exact: true }).fill('Presentasi Efektif');
  await s.getByRole('button', { name: 'Cari Event', exact: true }).click();
  await s.waitForLoadState('networkidle');
  await expect(s.getByRole('heading', { name: /Workshop Presentasi Efektif/ })).toBeVisible();
  await snap(s, 10);
});
