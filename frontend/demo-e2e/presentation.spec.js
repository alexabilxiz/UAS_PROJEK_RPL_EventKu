import { expect, test } from '@playwright/test';

test('demo menyelaraskan kursi terakhir, peserta, CSV dan pembatalan', async ({ request }) => {
  async function login(role) {
    const response = await request.post('/api/v1/auth/login', {
      data: { email: `${role}@demo.test`, password: 'EventKuDemo123!' },
    });
    expect(response.status()).toBe(200);
    return { headers: { Authorization: 'Bearer ' + (await response.json()).accessToken } };
  }
  const student = await login('mahasiswa');
  const organizer = await login('penyelenggara');
  const event = '/api/v1/events/demo-event-1';
  const participants = '/api/v1/organizer/events/demo-event-1/participants';
  async function checkSeats(count) {
    const detail = (await (await request.get(event)).json()).event;
    expect(detail).toMatchObject({ quota: 8, reservedSeats: count });
    const list = await (await request.get(participants, organizer)).json();
    expect(list.total).toBe(count);
    const { csv } = await (await request.get(participants + '?format=csv', organizer)).json();
    expect(csv.trim().split('\r\n')).toHaveLength(count + 1);
    expect(csv.includes('mahasiswa@demo.test')).toBe(count === 8);
  }
  await checkSeats(7);
  const signup = await request.post(event + '/registrations', student);
  expect(signup.status()).toBe(201);
  const { registrationId } = await signup.json();
  try {
    await checkSeats(8);
    expect((await request.post('/api/v1/events/demo-event-2/registrations', student)).status()).toBe(409);
  } finally {
    expect((await request.delete('/api/v1/registrations/' + registrationId, student)).status()).toBe(200);
  }
  await checkSeats(7);
});
