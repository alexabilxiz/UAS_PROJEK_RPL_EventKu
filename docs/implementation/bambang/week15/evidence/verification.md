# Verifikasi Frontend, Arsitektur, dan Deployment Produksi — Minggu 15

- **Penyusun:** Bambang Herlambang (`5803024019`) — System Architect & Frontend Developer
- **Tanggal Verifikasi:** 27 November 2026
- **Lingkungan Uji Lokal:** Windows, Node.js `v22.16.0`, npm `10.9.2`, Vitest `5.1.0`, Vite `8.3.5`, Wrangler `4.168.0`, Playwright Chromium
- **Acuan Kode:** Branch `main`, commit `de1e74f`
- **URL Produksi Utama (Vercel Frontend + Proxy API):** https://eventku-ukwms.vercel.app
- **URL Backend API & Cadangan (Cloudflare Workers):** https://uas-projek-rpl-eventku.yuhugelo4.workers.dev
- **Swagger UI Live:** https://uas-projek-rpl-eventku.yuhugelo4.workers.dev/api-docs/
- **Cloudflare Workers Version ID:** `f4879fc2-106c-420f-b43e-f94914a02fc9`
- **Vercel Production Deployment ID:** `dpl_CVYWDdYpRH4PY8A7JiTFEVpYtRRe`

## Ringkasan Hasil Pemeriksaan

| Pemeriksaan | Perintah / Target | Hasil |
|---|---|---|
| Unit test frontend | `cd frontend && npm test` | **73/73 lulus** (7 file, 6,92 dtk) |
| Build produksi frontend | `cd frontend && npm run build` | **Berhasil** (`dist/index.html` 0,68 kB; CSS 8,14 kB gzip; JS 114,70 kB gzip) |
| Build aset statis Swagger UI | `npm run build:swagger` | **Berhasil** (9 berkas di `frontend/dist/api-docs/`, self-hosted tanpa CDN luar) |
| Regresi browser Playwright | `cd frontend && npx playwright test --workers=2` | **36/36 lulus** (Chromium, 24,2 dtk) |
| Demo E2E multi-peran Playwright | `cd frontend && npx playwright test -c playwright.demo.config.js` | **4/4 lulus** (Chromium, 17,3 dtk) |
| Unit & UAT API backend (Jest) | `cd backend && npm test` | **64/64 lulus** (9 suite, termasuk `docs.test.js`, 61/61 UAT API, dan 17/17 `uat-retest` pada `pg-mem`) |
| White-box code coverage backend | `cd backend && npx jest --coverage` | **86,08% Statements · 75,85% Branch · 84,77% Functions · 91,25% Lines** (memenuhi `NFR-MAINT-02` ≥ 60%) |
| Integrasi penuh lokal PG 18.1 | Vite + Express asli + PostgreSQL 18.1 | **6/6 lulus** (0 error JS; migrasi/seed, konkurensi nyata 8 RSVP paralel untuk 1 kursi `201=1`/`409=7`, BUG-01/BUG-02, poster, CSV — `SCRUM-16` **DONE**) |
| Dry-run & runtime Worker lokal | `npx wrangler deploy --dry-run` & `npx wrangler dev` | **Lulus** (16 aset statis, bundle Worker **304,79 KiB** gzip, `/api-docs` → `307 /api-docs/` → `200`, *Try it out* `/health` `200`) |
| **Deployment & verifikasi live** | `https://uas-projek-rpl-eventku.yuhugelo4.workers.dev` | **Lulus** (`Version ID f4879fc2-106c-420f-b43e-f94914a02fc9`, startup Worker `107 ms`, 0 *page error*, 0 kegagalan aset *first-party*, 0 overflow 360 px & 1440 px) |

## Detail Verifikasi Produksi Live (27 November 2026)

1. **Endpoint API & Neon PostgreSQL Live:**
   - `GET /health` → `200 OK` (`{"status":"ok"}`).
   - `GET /api/v1/categories` → `200 OK` (3 kategori aktif dari Neon PostgreSQL).
   - `GET /api/v1/events` → `200 OK` (13 event aktif tersaji di katalog produksi).
2. **Swagger UI & OpenAPI Live (Static Assets, 0 CPU Worker):**
   - `GET /api-docs` → `307 Temporary Redirect` ke `/api-docs/`.
   - `GET /api-docs/openapi.yaml` → `200 OK` (`47.081` byte).
   - Pengujian **Try it out** langsung dari browser Chromium pada `/api-docs/`:
     - `GET /health` → `200 OK` (`{"status": "ok"}`).
     - `GET /api/v1/categories` → `200 OK` (data kategori JSON live dari Neon).
3. **SPA Routing & Tata Letak Responsif Live:**
   - Hard refresh langsung pada `/events` (`1440 px` dan `360 px`) serta rute nested `/events/calendar` (`1440 px`) mengembalikan `200 OK` melalui `not_found_handling: "single-page-application"`.
   - Pemeriksaan `document.documentElement.scrollWidth > window.innerWidth` bernilai `false` pada seluruh viewport uji (`360 px` dan `1440 px`).
   - Tidak ada error JavaScript (`pageerror: []`) dan tidak ada request *first-party* yang gagal.

## Bukti Visual Produksi Live

- [Katalog publik live desktop 1440 px](produksi-katalog-desktop-1440.png)
- [Katalog publik live mobile 360 px tanpa overflow](produksi-katalog-mobile-360.png)
- [Kalender event bulanan live (hard refresh `/events/calendar`)](produksi-kalender-desktop-1440.png)
- [Swagger UI Live (`/api-docs/`) dan Try it out `GET /health` 200 OK](produksi-swagger-live-1440.png)

## Batas Verifikasi

Verifikasi live di atas bersifat *read-only* terhadap data produksi agar tidak mencemari database Neon yang sedang digunakan tim. Pengujian skenario tulis penuh (penyelenggara ajukan event → admin setujui → mahasiswa RSVP/batal → ekspor CSV) bersama 3–5 penguji nyata menjadi cakupan sesi simulasi end-to-end & UAT kelompok (koordinasi Dustin & Alexa, menggunakan [PANDUAN_UAT_PENGGUNA_EVENTKU.md](../../../reports/PANDUAN_UAT_PENGGUNA_EVENTKU.md)).

## Tindak lanjut temuan frontend (1 Desember 2026)

- **DEF-03 — Logout lintas tab.** Lulus di Chromium lokal dengan API simulasi. Setelah mahasiswa masuk dengan **Ingat saya** dan membuka dasbor pada tab kedua, tombol **Keluar** di tab pertama mengarahkan tab kedua ke halaman login. Perilaku ini sudah didukung kode frontend dan sekarang diperiksa langsung oleh tes Playwright.
- **DEF-04 — Foto kampus di halaman login.** Foto kini tampil sebagai banner ringkas pada layar hingga 680 px. Playwright memverifikasi foto terlihat dan termuat pada desktop 1440 px dan mobile 360 px, serta halaman tidak bergulir horizontal. [Bukti mobile](def-04-login-mobile-360.png) · [Bukti desktop](def-04-login-desktop-1440.png)

Verifikasi lokal mencatat 73 tes Vitest dan 36 tes Playwright lulus, serta build produksi frontend berhasil. Bukti di atas berasal dari perubahan lokal, sebelum deployment.

## Pemeriksaan ulang frontend (2 Desember 2026)

| Lingkungan | Cakupan | Hasil |
|---|---|---|
| Produksi, Chromium 360 px dan 1440 px | Buka katalog, kalender, dan login langsung. Cek heading halaman, tata letak, dan foto kampus di halaman login. | 6/6 pemeriksaan lulus. Semua halaman merespons HTTP 200. Foto kampus terlihat dan termuat pada kedua ukuran. Tidak ada gulir horizontal atau error JavaScript pada halaman yang diperiksa. |
| Demo lokal, Chromium | `npx playwright test --config playwright.demo.config.js`, termasuk pengajuan, persetujuan, dan RSVP lintas peran. | 4/4 tes lulus. |
| Lokal dengan API simulasi, Chromium | `npx playwright test e2e/events.spec.js`, termasuk filter katalog, pengajuan, RSVP, dan pembatalan RSVP. | 13/13 tes lulus. |

Alur tulis produksi lengkap dan hasil UAT pengguna masih terbuka. Pemeriksaan produksi pada tanggal ini mencakup halaman publik.

## Bukti alur frontend lintas peran di demo lokal

Chromium menguji penyelenggara, admin, dan mahasiswa dengan akun demo. Setelah admin menyetujui event uji berkuota satu kursi, event muncul di hasil pencarian katalog. Mahasiswa mendaftar, memeriksa kuota, membatalkan pendaftaran lewat halaman Pendaftaran saya, lalu membuka kembali detail event. Riwayat menampilkan status **Dibatalkan**.

| Langkah | Hasil pada browser mahasiswa 360 px |
|---|---|
| Setelah persetujuan | Event muncul di [katalog](demo-week15-katalog.png). |
| Sebelum RSVP | [Detail event](demo-week15-sebelum-rsvp.png) menunjukkan 1 kursi tersedia. |
| Sesudah RSVP | [Detail event](demo-week15-sesudah-rsvp.png) menunjukkan mahasiswa terdaftar dan kuota penuh. |
| Sesudah batal RSVP | [Detail event](demo-week15-sesudah-batal.png) kembali menunjukkan 1 kursi tersedia dan tombol Daftar Event aktif. |

Bukti visual ini diambil pada mode demo lokal. Verifikasi alur tulis di produksi dan UAT pengguna nyata masih terbuka.

## Pemeriksaan detail event dan alur RSVP produksi (3 Desember 2026)

Chromium pada lebar 360 px membuka detail Festival Musik Kampus 2026 di link produksi (`https://uas-projek-rpl-eventku.yuhugelo4.workers.dev`) dan menguji siklus RSVP serta pembatalannya menggunakan akun mahasiswa uji terverifikasi UKWMS (`uji.rsvp.bambang@student.ukwms.ac.id`). Seluruh halaman tidak bergulir horizontal (`scrollWidth <= innerWidth`) dan mencatat 0 error JavaScript (`pageerror: []`).

| Tahap di Produksi (360 px) | Status & Kuota | Bukti |
|---|---|---|
| Kondisi awal (sebelum RSVP) | `1 / 20 terdaftar`, 19 tempat tersedia (sesuai respons API detail publik HTTP 200) | [Detail awal produksi](produksi-detail-kuota-mobile-360.png) |
| Sesudah RSVP (`POST /registrations` → `201`) | `2 / 20 terdaftar`, 18 tempat tersedia, status *Anda sudah terdaftar di event ini* | [Sesudah RSVP produksi](produksi-sesudah-rsvp-mobile-360.png) |
| Sesudah batal RSVP (via `/mahasiswa/pendaftaran`) | Kembali `1 / 20 terdaftar`, 19 tempat tersedia, tombol **Daftar Event** aktif kembali | [Sesudah batal produksi](produksi-sesudah-batal-mobile-360.png) |

Dengan demikian, perubahan status dan kuota `1 → 2 → 1` (tersedia `19 → 18 → 19`) pada lingkungan produksi telah terverifikasi dan kuota event kembali ke kondisi semula. Rekap respons pengguna tersedia di Bagian 23 [Laporan Akhir](../../../../reports/EventKu_Laporan_Akhir_Kelompok_IV.pdf). Ekspor respons belum mencatat URL lingkungan pengujian atau hasil UAT-03 untuk admin.

## Deployment Frontend Utama di Vercel (3 Desember 2026)

Karena sebagian operator seluler Indonesia (mis. XL) memblokir DNS domain bawaan `*.workers.dev`, frontend Vite di-deploy ke **Vercel** (`https://eventku-ukwms.vercel.app`, deployment `dpl_CVYWDdYpRH4PY8A7JiTFEVpYtRRe`) dengan `vercel.json` *rewrite* (proxy server-side `/api/*` dan `/health` ke Cloudflare Workers `https://uas-projek-rpl-eventku.yuhugelo4.workers.dev`). Cloudflare Workers tetap aktif sebagai backend API, Cron Trigger, Swagger UI, dan URL cadangan.

- **Verifikasi live lengkap Bagian 7.2 pada `https://eventku-ukwms.vercel.app` (20/20 lulus, *read-only*):**
  - `GET /health` → `200 OK` (`{"status":"ok"}`); header keamanan `x-content-type-options: nosniff` aktif dan `x-powered-by` disembunyikan.
  - `GET /api/v1/categories` (3 kategori) & `GET /api/v1/events` (2 event aktif) → `200 OK` lewat proxy Vercel.
  - Poster same-origin `GET /api/v1/assets/posters/:id` → `200 OK` (`image/jpeg`).
  - Proteksi & RBAC: `GET /api/v1/auth/me` tanpa token → `401`; Mahasiswa ke `GET /api/v1/admin/stats` → `403`.
  - Login PBKDF2 ketiga peran (**Mahasiswa**, **Penyelenggara**, **Admin**) → `200 OK`; `POST /api/v1/auth/logout` mencabut sesi JWT (`200 → 401`).
  - Ekspor CSV peserta live `GET /api/v1/organizer/events/:id/participants?format=csv` → `200 OK` (header `"Nama","Email","Waktu daftar (ISO 8601)"`).
  - Hard refresh SPA pada `/events`, `/events/calendar`, dan `/login` di `360 px` & `1440 px` (6/6 rute) → `200 OK`, `0 overflow`, `0 pageerror`, `0` request *first-party* gagal; tombol isi cepat login mengisi akun uji dan berhasil masuk ke `/dashboard`.
  - Akses jaringan nyata: terverifikasi berjalan normal pada WiFi maupun data seluler XL.
  - Pengukuran simulasi **4G standar** (`NFR-PERF-01`, 4 Mbps down / 3 Mbps up / 170 ms RTT, 360 px, 3 kali muat per rute, 4 Desember 2026): `/` rata-rata **2,04 dtk** (`h1` **2,11 dtk**) dan `/events` rata-rata **0,75 dtk** (`h1` **0,82 dtk**) — keduanya memenuhi target **≤ 3 detik**.
  - Otomasi backup harian (`NFR-REL-02`): workflow `.github/workflows/db-backup.yml` (cron harian `02.00 WIB`, `pg_dump | gzip -9`, retensi 30 hari, siap aktif dengan `secrets.DATABASE_URL`) melengkapi *Point-in-Time Restore* 6 jam Neon.
  - Pengaman tombol demo login: `LoginPage.jsx` dilengkapi feature flag `VITE_SHOW_DEMO_ACCOUNTS` sehingga mode demo UAS dapat dinonaktifkan lewat variabel environment tanpa mengubah kode.
