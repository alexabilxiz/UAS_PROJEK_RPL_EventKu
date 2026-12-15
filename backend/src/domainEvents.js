import { createSubject } from './lib/subject.js';
import { notifyInterested, notifyRegistrants, notifyStudent } from './lib/notify.js';

// Rangkai pengamat satu kali saat modul dimuat, bukan untuk setiap permintaan.
const published = createSubject();
const cancelled = createSubject();
const rescheduled = createSubject();
const registered = createSubject();

published.subscribe(notifyInterested);
cancelled.subscribe((q, event) => notifyRegistrants(q, event, 'event_dibatalkan'));
rescheduled.subscribe((q, event) => notifyRegistrants(q, event, 'jadwal_berubah'));
registered.subscribe((q, { userId, event }) => notifyStudent(q, userId, event, 'rsvp'));

// Rute hanya dapat menerbitkan kejadian, tanpa mengubah langganan.
export const events = Object.freeze({
  published: published.publish,
  cancelled: cancelled.publish,
  rescheduled: rescheduled.publish,
  registered: registered.publish,
});
