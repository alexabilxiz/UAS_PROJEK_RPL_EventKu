# Phase 1C — Design Traceability Audit: EventKu

**Post-Development OOAD Reference Audit**  
Mata Kuliah: **INF300 – Rekayasa Perangkat Lunak** · Program Studi S1 Informatika  
**Universitas Katolik Widya Mandala Surabaya (UKWMS)**  
Kelompok IV · Versi Kode Ter-audit: `v1.0.3` (Commit `main` / PR #15) · Tanggal Audit: 17 Desember 2026

---

## Ringkasan Audit

Audit ini memverifikasi keterlacakan artefak desain OOAD EventKu (*Class Diagrams* Gambar 4.4–4.7, *Design Patterns* Gambar 4.8–4.14, dan *Sequence Diagram* Gambar 3.4) terhadap berkas kode sumber nyata pada `backend/src/` dan `frontend/src/`. Dokumen ini melengkapi **Tabel 3.4 (Matriks Keterlacakan Kebutuhan / RTM)** pada Bab 3.5 laporan utama.

---

## Section 1 · Class Traceability Matrix

Pemetaan setiap kelas/komponen rancangan dari **Gambar 4.4–4.7** (Bab IV) ke implementasi aktual pada repositori:

| Design Class / Component | Diagram Sumber | Status | Code File (Aktual) | Notes / Rationale |
|---|---|---|---|---|
| `AuthController` | Gambar 4.4 | Renamed / Modular | `backend/src/routes/auth.js` (L1–176) | Diimplementasikan sebagai router Express (`POST /register`, `/login`, `/logout`, `/forgot-password`, `/reset-password`). Lihat `DEV-001`. |
| `SessionMiddleware` / `AuthGuard` | Gambar 4.4 | Exists | `backend/src/middleware/auth.js` (L6–47) | `userFromRequest`, `requireAuth`, `optionalAuth`, `requireRole`, `requireVerifiedOrganization`. |
| `SessionRepository` / `UserRepository` | Gambar 4.4 | Merged | `backend/src/repositories/auth.js` (L4–91) | Pengelolaan user, sesi (`createSession`, `findSession`, `deleteSession`), dan token reset disatukan per domain `auth`. |
| `PasswordHasher` | Gambar 4.4 | Exists | `backend/src/lib/password.js` (L14–71) | `hashPassword`, `verifyPassword`, `derivePbkdf2`, `dummyPasswordHash` (anti timing-attack). |
| `EventController` | Gambar 4.5 | Renamed / Modular | `backend/src/routes/events.js` (L14–70), `backend/src/routes/organizer.js` (L1–102) | Katalog publik & pengajuan di `routes/events.js`; manajemen milik penyelenggara & ekspor CSV di `routes/organizer.js`. |
| `EventRepository` | Gambar 4.5, 4.9 | Exists | `backend/src/repositories/events.js` (L8–97), `backend/src/repositories/organizer.js` (L4–59) | `listPublished`, `findById`, `createDraft`, `submitDraft`, `completeFinished`, `dueReminders`. |
| `ModerationController` / `AdminController` | Gambar 4.5 | Exists | `backend/src/routes/admin.js` (L1–151) | Antrean moderasi, persetujuan/penolakan beralasan, verifikasi organisasi & akun. |
| `ModerationRepository` | Gambar 4.5 | Merged | `backend/src/repositories/admin.js` (L54–105) | `moderationQueue`, `recordDecision`, `moderationHistory`, `setOrganizationStatus`. |
| `RegistrationService` | Gambar 4.6 | Merged | `backend/src/routes/registrations.js` (L17–46) | Fungsi `registerForEvent(eventId, user)` mengeksekusi transaksi RSVP atomik; dipanggil oleh `routes/events.js:66`. Lihat `DEV-003`. |
| `RegistrationRepository` | Gambar 4.6 | Exists | `backend/src/repositories/registrations.js` (L3–73) | `findEvent`, `findRegistration`, `reserveSeat` (atomic `reserved_seats < quota`), `reactivate`, `insert`, `cancel`, `releaseSeat`. |
| `NotificationSubject` (`Observable`) | Gambar 4.7, 4.10 | Exists | `backend/src/lib/subject.js` (L3–14), `backend/src/domainEvents.js` (L5–21) | `createSubject()` dengan `subscribe()` & `publish()`, dibekukan via `Object.freeze` pada `domainEvents.js:16`. Lihat `DEV-002`. |
| `NotificationObserver` / `NotificationService` | Gambar 4.7, 4.10 | Exists | `backend/src/lib/notify.js` (L5–26) | `notifyStudent`, `notifyRegistrants`, `notifyInterested` menulis notifikasi *in-app* & antrean `email_outbox`. |
| `NotificationRepository` | Gambar 4.7 | Exists | `backend/src/repositories/notifications.js` (L4–66) | `insertNotification`, `enqueueEmail`, `listRegistrants`, `listInterested`, `markRead`. |
| `HttpError` | Gambar 4.8 | Exists | `backend/src/lib/errors.js` (L1–26) | Kelas `HttpError` + factory `badRequest`, `unauthorized`, `forbidden`, `notFound`, `conflict`, `invalid`. |
| `WorkerHttpAdapter` | Gambar 4.11 | Added (As-Built) | `backend/src/worker.js` (L20–109) | Adaptasi Express ke Cloudflare Workers (`httpServerHandler`, `createLazyNeonPool`, `fetch`, `scheduled`). Lihat `DEV-004`. |

---

## Section 2 · Design Pattern Audit

Audit implementasi 4 pola desain utama yang didokumentasikan pada **Bab 4.4 (Tabel 4.4 & Gambar 4.8–4.14)**:

### Pattern 1: Model–View–Controller (MVC)
- **Design Intent**: Memisahkan antarmuka SPA (View), pengendali permintaan & otorisasi HTTP (Controller), dan akses data/domain (Model).
- **Evidence in Code**:
  - **View**: `frontend/src/pages/` & `frontend/src/services/` (panggilan API klien dan pemetaan respons).
  - **Controller**: `backend/src/routes/*.js` (mis. `backend/src/routes/events.js:14-68`, `backend/src/routes/registrations.js:48-80`, `backend/src/routes/admin.js:1-151`) + `backend/src/middleware/auth.js:26-47` + `backend/src/middleware/errorHandler.js:4-32`.
  - **Model**: `backend/src/repositories/*.js` + `backend/src/db.js:35-53` (`query`, `transaction`).
- **Audit Verdict**: **PASS** — Pemisahan tanggung jawab terjaga konsisten; berkas rute tidak menulis kueri SQL mentah secara langsung.

### Pattern 2: Repository Pattern
- **Design Intent**: Mengenkapsulasi seluruh kueri SQL PostgreSQL berparameter di balik fungsi repository per domain (`events`, `registrations`, `auth`, `admin`, `organizer`, `student`, `notifications`, `assets`, `categories`, `mail`).
- **Evidence in Code**:
  - `backend/src/repositories/events.js:8-48` (`listPublished`: filter dinamis + paginasi + `COUNT(*) OVER()` berparameter).
  - `backend/src/repositories/registrations.js:34-40` (`reserveSeat`: `UPDATE events SET reserved_seats = reserved_seats + 1 WHERE id = $1 AND status = 'disetujui' AND reserved_seats < quota AND end_at > $2`).
  - `backend/src/repositories/auth.js:4-91` & `backend/src/repositories/admin.js:5-131`.
- **Audit Verdict**: **PASS** — 100% akses basis data melewati lapisan `backend/src/repositories/` dengan kueri berparameter (`$1, $2, ...`), terverifikasi pula oleh uji statis `NFR-SEC-04` (`backend/tests/api-security.test.js`).

### Pattern 3: Observer Pattern (Transactional Domain Events)
- **Design Intent**: Memisahkan pemicu kejadian domain (*event published*, *cancelled*, *rescheduled*, *registered*) dari mekanisme pengiriman notifikasi kepada mahasiswa.
- **Evidence in Code**:
  - Subject abstrak: `backend/src/lib/subject.js:3-14` (`createSubject()` mengembalikan `{ subscribe, publish }`).
  - Pendaftaran observer terpusat: `backend/src/domainEvents.js:5-21` (4 subjek: `published`, `cancelled`, `rescheduled`, `registered`; hanya metode `publish` diekspor via `Object.freeze`).
  - Concrete observers: `backend/src/lib/notify.js:5-26` (`notifyStudent`, `notifyRegistrants`, `notifyInterested`).
  - Pemanggilan dari domain: `backend/src/routes/registrations.js:43` (`await domainEvents.registered(q, { userId: user.id, event })`).
- **Audit Verdict**: **PASS (dengan deviasi terdokumentasi `DEV-002`)** — Kontrak Subject–Observer terpenuhi penuh; eksekusi dilakukan sinkron di dalam transaksi DB `q` agar status data dan notifikasi *in-app* atomik.

### Pattern 4: Adapter Pattern (Cloudflare Workers HTTP & Neon Pool)
- **Design Intent**: Menjalankan aplikasi Express Node.js yang sama pada runtime serverless Cloudflare Workers tanpa menduplikasi logika rute.
- **Evidence in Code**:
  - `backend/src/worker.js:20-41` (`createLazyNeonPool`: membungkus `@neondatabase/serverless` `Pool` agar kompatibel dengan antarmuka `pg.Pool` yang dipakai `backend/src/db.js`).
  - `backend/src/worker.js:43-69` (`getHandler`: mengadaptasi Express `app` melalui `httpServerHandler({ port: WORKER_PORT })` dari `cloudflare:node`).
  - `backend/src/worker.js:83-109` (`export default { fetch, scheduled }`).
- **Audit Verdict**: **PASS** — Adaptasi bersih; kode bisnis di `backend/src/routes/` dan `backend/src/repositories/` 100% agnostik terhadap runtime Node.js vs Cloudflare Workers.

---

## Section 3 · Sequence Diagram Trace

Penelusuran langkah demi langkah untuk **Gambar 3.4 Diagram Sekuens Pendaftaran Internal (`UC-05` — Happy Path & Conflict Guard)** dari HTTP request hingga *commit* PostgreSQL:

| # | Diagram Step (Gambar 3.4) | Code Method / Handler | File | Line |
|---|---|---|---|---|
| 1 | Mahasiswa → API: `POST /api/events/:eventId/registrations` | `router.post('/:eventId/registrations', ...)` | `backend/src/routes/events.js` | 63 |
| 2 | API → AuthMiddleware: verifikasi JWT & sesi aktif DB | `requireAuth` → `userFromRequest()` → `authRepo.findSession()` | `backend/src/middleware/auth.js` | 6–31 |
| 3 | AuthMiddleware → API: cek peran `mahasiswa` & verifikasi UKWMS | `requireRole('mahasiswa')` + cek `req.user.ukwms_verified !== true` | `backend/src/middleware/auth.js` / `routes/events.js` | 40–43 / 65 |
| 4 | EventRoute → RegistrationService: jalankan RSVP atomik | `registerForEvent(id, req.user)` | `backend/src/routes/events.js` → `routes/registrations.js` | 66 → 17 |
| 5 | RegistrationService → DB: mulai transaksi PostgreSQL | `transaction(async (q) => ...)` (`BEGIN` / `COMMIT` / `ROLLBACK`) | `backend/src/db.js` | 40–53 |
| 6 | RegistrationService → RegistrationRepo: validasi status & jadwal event | `registrationsRepo.findEvent(q, eventId)` | `backend/src/routes/registrations.js` → `repositories/registrations.js` | 20–25 → 22 |
| 7 | RegistrationService → RegistrationRepo: cek pendaftaran aktif ganda | `registrationsRepo.findRegistration(q, eventId, user.id)` | `backend/src/routes/registrations.js` → `repositories/registrations.js` | 27–28 → 28 |
| 8 | RegistrationService → RegistrationRepo: reservasi kursi atomik (`reserved_seats < quota`) | `registrationsRepo.reserveSeat(q, eventId, now)` (409 jika `rowCount === 0`) | `backend/src/routes/registrations.js` → `repositories/registrations.js` | 32–33 → 34–40 |
| 9 | RegistrationService → RegistrationRepo: simpan baris pendaftaran / reaktivasi | `registrationsRepo.insert(...)` atau `reactivate(...)` | `backend/src/routes/registrations.js` → `repositories/registrations.js` | 36–42 → 42–54 |
| 10 | RegistrationService → DomainEvents (Observer): catat notifikasi RSVP | `domainEvents.registered(q, { userId, event })` → `notifyStudent()` | `backend/src/routes/registrations.js` → `domainEvents.js` → `lib/notify.js` | 43 → 13 → 5–14 |
| 11 | API → Mahasiswa: kembalikan `201 Created` `{ registrationId, status: 'aktif' }` | `res.status(201).json(registration)` | `backend/src/routes/events.js` | 67 |

**Alur Alternatif (Konflik Kuota / Rollback)**:
- Bila dua permintaan memperebutkan kursi terakhir, `reserveSeat()` (`repositories/registrations.js:34-40`) mengeksekusi `UPDATE` bersyarat tunggal pada PostgreSQL; transaksi kedua menerima `rowCount === 0` dan melempar `conflict('Kuota event sudah penuh.')` (`HTTP 409`, `routes/registrations.js:33`). Bila langkah `insert` atau `notifyStudent` gagal, `transaction()` (`db.js:40-53`) otomatis mengeksekusi `ROLLBACK` sehingga kursi kembali utuh.

---

## Section 4 · Design Deviation Log

| Field | DEV-001 | DEV-002 | DEV-003 | DEV-004 |
|---|---|---|---|---|
| **Type** | Class / Paradigm | Pattern (Observer) | Class / Module Merge | Pattern (Adapter) |
| **Design Element** | Kelas OOP pada Gambar 4.4–4.7 | Pemisahan notifikasi dari transaksi (Gambar 4.10) | `RegistrationService` terpisah (Gambar 4.6) | Adaptasi serverless Cloudflare Workers |
| **Design Intent** | Diagram kelas UTS memodelkan controller, service, dan repository sebagai kelas OOP. | Rancangan awal memisahkan pengiriman notifikasi di luar transaksi moderasi/pendaftaran. | Kelas layanan terpisah di antara `EventController` dan `RegistrationRepository`. | Belum direncanakan pada UTS Minggu 7; aplikasi awal ditargetkan ke Node.js standar. |
| **Actual Implementation** | Modul ES fungsional (`backend/src/routes/*.js`, `repositories/*.js`, `lib/*.js`); kelas ES hanya pada `HttpError` (`lib/errors.js:1`). | `createSubject()` (`lib/subject.js:3-14`) & `domainEvents.js:5-21` memanggil observer sinkron dalam transaksi DB `q`; email keluar via `email_outbox` + cron (`worker.js:99-108`). | Fungsi `registerForEvent` diekspor langsung dari `routes/registrations.js:17-46` dan dipanggil `routes/events.js:66`. | `backend/src/worker.js:20-109` (`createLazyNeonPool`, `httpServerHandler`, `applyWorkerEnv`). |
| **Rationale** | Idiomatis untuk Express/Node.js modern dan menjaga ukuran bundel Cloudflare Workers tetap ringan tanpa *boilerplate* instansiasi kelas. | Menjamin konsistensi atomik antara perubahan data dan notifikasi *in-app* tanpa membutuhkan *message broker* eksternal pada v1.0. | Menghindari berkas pembungkus tipis sambil tetap mempertahankan fungsi yang mudah diuji secara independen. | Diperlukan untuk menjalankan backend Express secara identik pada produksi Cloudflare Workers + Neon PostgreSQL. |
| **Impact** | Batas tanggung jawab antar-lapisan tetap 100% setara; tidak ada dampak fungsional. | Penulisan notifikasi menambah waktu kecil di dalam transaksi; pengiriman email tetap asinkron lewat `email_outbox`. | Struktur direktori lebih ringkas; cakupan uji unit tetap penuh (160/160 backend tests lulus). | Memungkinkan *single codebase* untuk lingkungan lokal (`server.js`) dan produksi/staging Workers (`worker.js`). |
| **Re-alignment Required?** | **No** (sudah dijelaskan pada Bab 4.3 & 4.4). | **Planned for v2.0** (antrean asinkron masuk Tabel 7.1). | **No** (deviasi wajar dan terdokumentasi). | **Done** (sudah ditambahkan pada Gambar 4.3 & Gambar 4.11). |

---

## Section 5 · Audit Summary

### Audit Summary Dashboard

| Metric | Count | Status |
|---|---|---|
| Total komponen/kelas rancangan diaudit | 15 | Dari Gambar 4.4–4.11 (Bab IV) |
| Komponen terimplementasi penuh (*Exists / Added*) | 10 | 66,7% langsung cocok nama & kontrak |
| Komponen diubah nama / digabung (*Renamed / Merged*) | 5 | 33,3% terdokumentasi di `DEV-001` & `DEV-003` |
| Komponen hilang (*Missing*) | 0 | **0% hilang** (target = 0) |
| Design patterns diaudit | 4 | MVC, Repository, Observer, Adapter |
| Design patterns terimplementasi benar | 4 / 4 | 100% terverifikasi pada berkas & baris kode nyata |
| Sequence diagram ditelusuri | 1 | Gambar 3.4 (`UC-05` Pendaftaran Internal, 11 langkah) |
| Langkah sequence tanpa padanan kode | 0 | 11 / 11 langkah tertaut ke baris kode aktual |
| Total entri deviasi desain | 4 | `DEV-001` s.d. `DEV-004` (seluruhnya beralasan & terdokumentasi) |

### Overall Audit Verdict

**PASS** — Seluruh 15 komponen rancangan, 4 *design pattern*, dan 11 langkah *sequence diagram* pendaftaran internal telah diverifikasi terhadap kode sumber aktual `EventKu` (`v1.0.3`) tanpa komponen yang hilang (`0 missing`). Seluruh 4 penyesuaian implementasi (`DEV-001`–`DEV-004`) memiliki justifikasi teknis yang jelas dan konsisten dengan Bab IV laporan proyek.

---

*Dokumen ini disusun sebagai pelengkap OOAD Phase 1C dan disimpan pada repositori di `/docs/design-audit/Design_Traceability_Audit_EventKu.md` bersama artefak laporan akhir.*
