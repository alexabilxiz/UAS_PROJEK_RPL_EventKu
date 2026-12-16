import { test, expect } from '@playwright/test';

test('TC-12: kombinasi kategori, rentang tanggal dan penyelenggara', async ({ page, request }) => {
  const response = await request.get('/api/v1/events/demo-event-2');
  expect(response.ok()).toBeTruthy();
  const { event } = await response.json();
  const date = (offset) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' })
    .format(new Date(Date.parse(event.startAt) + offset * 86400000));
  const cases = [
    [event.categoryId, date(0), event.organizationId, 1],
    ['workshop', date(0), event.organizationId, 0],
    [event.categoryId, date(-1), event.organizationId, 0],
    [event.categoryId, date(0), 'org-tidak-cocok', 0],
  ];
  for (const [category, day, organizer, count] of cases) {
    await page.goto('/events');
    await page.locator('#event-category').selectOption(category);
    await page.locator('#event-organizer').fill(organizer);
    await page.getByRole('checkbox', { name: /rentang tanggal/i }).check();
    await page.locator('#event-from-date').fill(day);
    await page.locator('#event-to-date').fill(day);
    const pending = page.waitForResponse(r => r.url().includes('/api/v1/events?') &&
      new URL(r.url()).searchParams.get('organizer') === organizer);
    await page.getByRole('button', { name: 'Cari Event', exact: true }).click();
    const result = await pending;
    expect(result.status()).toBe(200);
    expect((await result.json()).total).toBe(count);
    await expect(page.locator('.event-card')).toHaveCount(count);
    if (count) await expect(page.locator('.event-card')).toContainText(event.title);
    else await expect(page.getByText('Event tidak ditemukan', { exact: true })).toBeVisible();
    console.log(JSON.stringify({ category, day, organizer, count }));
    if (process.env.PROOF_DIR && (count || organizer === 'org-tidak-cocok')) {
      await page.screenshot({ path: process.env.PROOF_DIR + '/filter-' + count + '.png', fullPage: true });
    }
  }
});
