# Week 10 — Dokumentasi PostgreSQL Lokal (Pengujian Integrasi) dan Neon PostgreSQL (Produksi)

Dokumentasi ini disusun untuk memenuhi tugas **Week 10**: menjelaskan penggunaan PostgreSQL lokal untuk pengujian integrasi, migrasi database (`db:migrate`), pengisian data awal (`db:seed`), serta penggunaan Neon PostgreSQL untuk produksi tanpa server staging terpisah.

---

## 1. Arsitektur Lingkungan Basis Data EventKu

Proyek EventKu menerapkan strategi pemisahan lingkungan basis data yang efisien dan andal:
1. **Lingkungan Lokal (Pengujian Integrasi & Pengembangan):**
   - Menggunakan **PostgreSQL Lokal** (atau `pg-mem` dalam unit test terisolasi).
   - Digunakan oleh pengembang untuk menjalankan migrasi skema, pengujian fungsional, dan integrasi API (`jest` test suite).
2. **Lingkungan Produksi:**
   - Menggunakan **Neon PostgreSQL** (serverless Postgres cloud berperforma tinggi).
   - Terhubung langsung dengan backend Cloudflare Workers/Node.js production.
3. **Catatan Server Staging:**
   - **Tidak ada server staging terpisah** yang digunakan dalam siklus rilis EventKu untuk menghindari overhead pengelolaan infrastruktur tambahan. Pengujian integrasi dilakukan secara menyeluruh di lingkungan lokal, dan deployment langsung diverifikasi pada environment produksi Neon.

---

## 2. Migrasi Database (`db:migrate`)

Migrasi database EventKu dikelola melalui skrip otomatis `backend/db/migrate.js` yang membaca berkas idempoten `backend/db/schema.sql`. Sifat idempoten memastikan skrip aman dijalankan berulang kali tanpa merusak data atau menyebabkan konflik (`CREATE TABLE IF NOT EXISTS`).

### Perintah Migrasi:
```bash
cd backend
npm run db:migrate
```

### Implementasi `backend/db/migrate.js`:
```javascript
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { getPool, closePool } from '../src/db.js';

export async function migrate(pool = getPool()) {
  const sql = await readFile(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8');
  await pool.query(sql);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  migrate().then(() => console.log('Migrasi selesai.')).catch((error) => {
    console.error('Migrasi gagal:', error.message);
    process.exitCode = 1;
  }).finally(closePool);
}
```

---

## 3. Pengisian Data Awal (`db:seed`)

Skrip seed (`backend/db/seed.js`) berfungsi untuk mengisi data dasar seperti kategori event (`Workshop`, `Seminar`, `Kompetisi`), akun admin awal dari environment (`ADMIN_EMAIL`, `ADMIN_PASSWORD`), serta opsi data demo (`SEED_DEMO=true`) untuk pengujian katalog dan RSVP.

### Perintah Seed:
```bash
cd backend
npm run db:seed
```

---

## 4. Skema 17 Tabel Basis Data EventKu

Berikut adalah daftar lengkap 17 tabel yang didefinisikan dalam `backend/db/schema.sql`:

1. **`organizations`** — Menyimpan data organisasi kampus beserta status verifikasi (`pending` | `verified` | `suspended`).
2. **`categories`** — Kategori kegiatan (Workshop, Seminar, Kompetisi, dll.).
3. **`users`** — Data pengguna aplikasi dengan peran (`mahasiswa`, `penyelenggara`, `admin`) dan status akun.
4. **`sessions`** — Manajemen token sesi login aktif per pengguna (mendukung pencabutan sesi / pembatalan token).
5. **`password_resets`** — Token hash untuk pemulihan kata sandi pengguna.
6. **`events`** — Detail kegiatan kampus (judul, deskripsi, waktu mulai/selesai, kuota, moda pendaftaran, status moderasi).
7. **`registrations`** — Pencatatan pendaftaran / RSVP mahasiswa ke suatu event (unik per pasangan `event_id` dan `user_id`).
8. **`moderation_history`** — Riwayat keputusan admin dalam memoderasi event (disetujui, ditolak, dibatalkan).
9. **`organizer_notifications`** — Notifikasi hasil moderasi yang dikirimkan kepada penyelenggara.
10. **`organizer_notification_reads`** — Status pembacaan notifikasi oleh penyelenggara.
11. **`student_notifications`** — Notifikasi personal untuk mahasiswa (event baru sesuai minat, RSVP, perubahan jadwal, pengingat).
12. **`email_outbox`** — Antrean email keluar (mendukung simulasi endpoint demo mail).
13. **`reminders_sent`** — Penanda pengingat H-1 agar mahasiswa tidak menerima pengingat ganda untuk jadwal yang sama.
14. **`student_interests`** — Preferensi kategori minat mahasiswa untuk rekomendasi event.
15. **`favorites`** — Daftar event favorit / bookmark mahasiswa.
16. **`reviews`** — Penilaian dan ulasan mahasiswa terhadap event yang telah diikuti (rating 1–5).
17. **`posters`** — Penyimpanan aset poster event dalam format Base64 yang terasosiasi dengan organisasi.

---

## 5. Lampiran Bukti Eksekusi & Pengujian

Berikut adalah ringkasan bukti verifikasi pengujian integrasi backend, migrasi, dan seed yang sukses dijalankan:

- **Test Suite Berhasil (9 Test Suites, 64 Unit/Integration Tests):**
  - `docs.test.js`
  - `auth.test.js`
  - `seed.test.js` (memverifikasi migrasi, seed data idempoten, dan login admin)
  - `uat-extra.test.js`
  - `uat-retest.test.js`
  - `api-security.test.js`
  - `uat-flow.test.js`
  - `frontend-contract.test.js`
  - `uat-rate.test.js`

- **Log Eksekusi Pengujian Backend:**
  ```text
  Test Suites: 9 passed, 9 total
  Tests:       64 passed, 64 total
  Snapshots:    0 total
  Time:        5.262 s
  ```
