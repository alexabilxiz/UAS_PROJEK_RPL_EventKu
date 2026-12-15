import { test, expect, jest } from '@jest/globals';

const completeFinished = jest.fn();
const dueReminders = jest.fn();
const deliverPending = jest.fn();
const notifyStudent = jest.fn();
const recordReminder = jest.fn();
const q = jest.fn();
jest.unstable_mockModule('../../src/db.js', () => ({ transaction: work => work(q) }));
jest.unstable_mockModule('../../src/repositories/events.js', () => ({
  completeFinished, dueReminders, recordReminder,
}));
jest.unstable_mockModule('../../src/lib/notify.js', () => ({ notifyStudent }));
jest.unstable_mockModule('../../src/lib/email.js', () => ({ deliverPending }));
const { runScheduledJobs } = await import('../../src/lib/scheduler.js');

test('MOD-06 scheduler coordinates event status, reminders and email with simulated dependencies', async () => {
  const now = new Date('2026-12-14T09:00:00Z');
  const start = new Date('2026-12-15T08:00:00Z');
  completeFinished.mockResolvedValue({ rowCount: 1 });
  dueReminders.mockResolvedValue({ rows: [
    { registration_id: 'registration', user_id: 'student', id: 'event', title: 'Workshop', start_at: start },
  ] });
  const options = {};
  await runScheduledJobs(now, options);
  expect(completeFinished).toHaveBeenCalledWith(now);
  expect(dueReminders).toHaveBeenCalledWith(now, new Date('2026-12-15T09:00:00Z'));
  expect(recordReminder).toHaveBeenCalledWith(q, 'registration', start);
  expect(notifyStudent).toHaveBeenCalledWith(q, 'student', { id: 'event', title: 'Workshop' }, 'pengingat');
  expect(deliverPending).toHaveBeenCalledWith(options, now);
});
