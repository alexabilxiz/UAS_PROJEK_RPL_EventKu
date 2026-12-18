# EventKu

**Website kumpulan dan pendaftaran event kampus** · UAS INF300 Rekayasa Perangkat Lunak, Kelompok IV · S1 Informatika UKWMS

[**Buka EventKu**](https://eventku-ukwms.vercel.app) · [Demo lokal](#demo-lokal) · [Instalasi dan konfigurasi](#menjalankan-secara-lokal) · [Referensi proyek](#referensi-proyek)

## Berkas UAS

| Berkas | Tautan |
| --- | --- |
| Laporan akhir | [PDF v36 (251 halaman)](docs/reports/Laporan_EventKu_INF300.pdf) |
| Presentasi | [PowerPoint](docs/presentations/Presentasi_EventKu_INF300.pptx) · [Slide PDF](docs/presentations/Presentasi_EventKu_INF300.pdf) |
| Persiapan demo | [Panduan presentasi](docs/reports/Panduan_Demo.pdf) · [Video demo 60 detik](docs/presentations/Demo_EventKu.mp4) |

## Demo lokal

**Prasyarat:** Node.js 22.12 atau lebih baru dan npm. Instalasi pertama memerlukan internet.

Di Windows, ekstrak proyek dan jalankan [Demo-EventKu.cmd](Demo-EventKu.cmd). Jika lewat terminal, jalankan dari direktori utama proyek:

```sh
cd frontend
npm ci
npm run dev:demo
```

Buka [katalog lokal](http://127.0.0.1:5174/events). Mode demo menyediakan 10 kegiatan dan dua pengajuan. Pilih akun demo di halaman masuk, lalu klik **Masuk**. Gunakan profil browser terpisah atau keluar saat berganti peran.

| Peran | Alur yang didemonstrasikan |
| --- | --- |
| Mahasiswa | Daftar di Workshop Desain Produk, lalu muat ulang detail dan periksa bahwa 8 dari 8 tempat terisi. |
| Penyelenggara | Lihat daftar peserta dan ekspor CSV. Setelah mahasiswa membatalkan pendaftaran, muat ulang daftar dan periksa bahwa tersisa 7 peserta. |
| Admin | Setujui Workshop Presentasi Efektif. Buka katalog tanpa filter dan periksa bahwa kini ada 11 kegiatan. |

Untuk mengulang demo, hentikan server dengan Ctrl+C lalu jalankan kembali. Data demo tersimpan di server simulasi lokal.

Buka [catatan pembicara dan latihan tanya jawab](docs/reports/Panduan_Demo_EventKu.md) untuk berlatih. Video demo merangkai tangkapan layar dari [tes tiga peran](frontend/demo-e2e/film.spec.js).

![Tangkapan layar beranda EventKu dengan pilihan untuk mahasiswa, penyelenggara, dan admin](docs/qa/deployment-2026-12-14/beranda-1440.png)

*Tampilan beranda EventKu pada verifikasi produksi 14 Desember 2026.*

## Menjalankan Secara Lokal

Prasyarat: **Node.js >= 22.12**.

### 1. Backend API & Swagger UI Lokal

Detail konfigurasi `.env`, migrasi, dan seed database tersedia di [`backend/README.md`](backend/README.md).

```powershell
cd backend
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
# Atur .env untuk PostgreSQL lokal khusus pengembangan sebelum migrasi.
npm run db:migrate
npm run db:seed
npm run dev
```

Setelah backend berjalan, buka [Swagger UI lokal](http://localhost:3000/api-docs/) untuk mencoba endpoint API. Untuk deployment produksi, buka [Swagger UI di Vercel](https://eventku-ukwms.vercel.app/api-docs) atau [referensi API publik di Fern](https://eventku-ukwms.docs.buildwithfern.com/api-reference). Spesifikasi sumber tersedia di [`docs/openapi.yaml`](docs/openapi.yaml).

### 2. Frontend SPA

Folder [`frontend`](frontend/README.md) berisi implementasi React, Tailwind CSS, autentikasi, katalog event, pengajuan penyelenggara, RSVP mahasiswa, kalender bulanan WIB, serta dashboard penyelenggara dan admin.

```powershell
cd frontend
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm run dev
```

Arahkan `API_PROXY_TARGET` pada `frontend/.env.local` ke server backend (`http://127.0.0.1:3000`) untuk menjalankan alur dengan data nyata, atau jalankan `npm run dev:demo` di folder `frontend` untuk mencoba alur UI menggunakan data dummy.

### 3. Pengujian otomatis

Jalankan dari direktori utama setelah instalasi dependensi. Perintah berikut menjalankan tes unit backend, tes frontend, serta demo Chromium tanpa kredensial produksi.

```sh
npm --prefix backend test -- --runInBand tests/unit
cd frontend
npm test -- --run
npx playwright install chromium
npx playwright test -c playwright.demo.config.js
```

Tes demo menggunakan port 4191. Untuk pengujian yang membutuhkan PostgreSQL, ikuti [panduan backend](backend/README.md) dengan basis data uji terpisah. Lihat [panduan tinjauan kode](docs/qa/review-ulang-inf300.md) untuk batas pengujian unit.

## Referensi proyek

| Sumber | Tautan |
|---|---|
| **Aplikasi Produksi Utama (Vercel — Semua Jaringan/Seluler)** | https://eventku-ukwms.vercel.app |
| **Backend API & URL Cadangan (Cloudflare Workers)** | https://uas-projek-rpl-eventku.yuhugelo4.workers.dev |
| **Dokumentasi API Publik (Fern)** | [API Reference EventKu](https://eventku-ukwms.docs.buildwithfern.com/api-reference) |
| **Swagger UI Live (OpenAPI 3.0)** | [Swagger UI di Vercel](https://eventku-ukwms.vercel.app/api-docs) |
| **Dokumentasi QA Alexa** | [QA Test Suite di Fern](https://alexa-bix-s-team.docs.buildwithfern.com/) · [Postman Workspace](https://alexabixz1212-9078706.postman.co/workspace/Alexa-bix's-Workspace~26e0924a-878a-4e04-894f-0c8fc1ba6f47/documentation/54162513-9b1e6c7e-79b3-4c8b-a207-7c5a89e0f17e) |
| **Spesifikasi OpenAPI & Koleksi Postman** | [OpenAPI](docs/openapi.yaml) · [Postman API Lengkap](docs/postman/EventKu_Production_API_postman_collection.json) · [Smoke Test Vercel](docs/postman/EventKu_Production_Smoke_postman_collection.json) · [QA Lokal](docs/postman/EventKu_API_QA_postman_collection.json) |
| **Dokumentasi Arsitektur & Frontend** | [`DOKUMENTASI_TEKNIS_ARSITEKTUR_FRONTEND.md`](docs/implementation/bambang/week15/DOKUMENTASI_TEKNIS_ARSITEKTUR_FRONTEND.md) · [Lucidchart As-Built (Arsitektur & ERD 17 Tabel)](https://lucid.app/lucidchart/1e49cea3-1463-4e91-8273-05b652e5e93a/edit?invitationId=inv_abe0894b-1d2e-4a6b-aab0-2bc4c06a2120) · [Figma Layar Tambahan (As-Built UAS)](https://www.figma.com/design/MFsGfDpgd9SYjqdvOXsIQ3) |
| **Laporan akhir, audit & berita acara** | [Laporan INF300 v36 (251 hlm)](docs/reports/Laporan_EventKu_INF300.pdf) · [21 Layar Wireframe & Low-Fi](docs/design/Wireframe_dan_LowFi_21_Layar_EventKu.pdf) · [Audit Desain](docs/design-audit/Design_Traceability_Audit_EventKu.pdf) · [Lembar Persetujuan](docs/planning/Lembar_Persetujuan_Charter_dan_Desain_EventKu.md) · [BAST & Retrospektif](docs/reports/BAST_dan_Retrospective_EventKu.md) · [Riwayat pull request](https://github.com/alexabilxiz/UAS_PROJEK_RPL_EventKu/pulls?q=is%3Apr) |

## Tim Pengembang (Kelompok IV)

| Anggota | NRP | Peran |
|---|---|---|
| Dustin Pranata Wangsawidjaja | 5803024021 | Project Manager & Business Analyst |
| Bambang Herlambang | 5803024019 | System Architect & Frontend Developer |
| Audrey Elizabeth Gracesia | 5803024014 | Backend & UI/UX Developer |
| Alexa Bilxiz Aulia | 5803024023 | QA & DevOps |

## Struktur Repositori

```text
.
├── frontend/          # React 19, Vite 8, Tailwind CSS v4, Vitest, Playwright E2E
├── backend/           # Express 4 Modular Monolith API, PostgreSQL/Neon, Jest + Supertest
├── scripts/           # Build aset statis Swagger UI untuk Cloudflare Workers
├── docs/              # SRS, diagram, OpenAPI, koleksi Postman QA, laporan, catatan mingguan
├── vercel.json        # Konfigurasi frontend utama Vercel + reverse proxy /api/* & /health
├── wrangler.jsonc     # Konfigurasi deployment Worker (Backend API + Cron + Swagger UI + Cadangan)
└── package.json       # Skrip orkestrasi build & deploy produksi (npm run build / deploy)
```

## Implementasi & Bukti Mingguan (Frontend & Arsitektur)

- [Minggu 9–11 — Autentikasi & Guard Rute](docs/implementation/bambang/week9-11/README.md)
- [Minggu 12 — Katalog, Pengajuan Event, & RSVP](docs/implementation/bambang/week12/README.md)
- [Minggu 13 — Kalender Bulanan WIB & Regresi RSVP](docs/implementation/bambang/week13/README.md)
- [Minggu 14 — Perbaikan UI Responsif & Pemulihan RSVP](docs/implementation/bambang/week14/README.md)
- [Minggu 15 — Build Produksi, Vercel + Cloudflare Workers, & Dokumentasi Teknis](docs/implementation/bambang/week15/README.md) ([Laporan Verifikasi & Bukti Live](docs/implementation/bambang/week15/evidence/verification.md))
- [Minggu 16 — Final Check Produksi, Panduan Demo 5 Menit, & Penutupan UAS](docs/implementation/bambang/week16/README.md)

## QA & DevOps Documentation

### 1. Hosting & Deployment Produksi

**Arsitektur Produksi Final:**
- **Frontend Utama & Reverse Proxy (Vercel):** https://eventku-ukwms.vercel.app — menyajikan frontend SPA Vite (`frontend/dist`) dan meneruskan `/api/*` serta `/health` secara *same-origin* melalui [`vercel.json`](vercel.json) agar dapat diakses seluruh jaringan termasuk data seluler Indonesia (XL/Telkomsel/Indosat) tanpa terdampak blokir DNS `*.workers.dev`.
- **Backend API, Cron Trigger, Swagger UI & URL Cadangan (Cloudflare Workers):** https://uas-projek-rpl-eventku.yuhugelo4.workers.dev (`uas-projek-rpl-eventku`) — menjalankan Express API Worker (`backend/src/worker.js` via `cloudflare:node` `httpServerHandler`), Placement Hint `aws:us-east-2` mengikuti region Neon, Cron Trigger per jam (`0 * * * *`), dan Swagger UI self-hosted ([`/api-docs/`](https://uas-projek-rpl-eventku.yuhugelo4.workers.dev/api-docs/)).
- **Staging Live (Cloudflare Workers):** `eventku-staging` (`wrangler.staging.jsonc`) untuk verifikasi terisolasi sebelum deploy produksi.
- **Database:** **Neon PostgreSQL** melalui `@neondatabase/serverless` (`poolQueryViaFetch: true` untuk query tunggal + WebSocket interaktif untuk transaksi RSVP atomik).
- **Build & Deploy dari root repositori** *(dengan secrets `DATABASE_URL` dan `JWT_SECRET` di Cloudflare Workers)*:

```powershell
npm run build
npx wrangler deploy
```

[Workflow cadangan terenkripsi](.github/workflows/db-backup.yml) memakai konfigurasi GitHub Actions. Jangan menyertakan kredensial atau isi cadangan dalam paket demo.

### 2. Testing Tools

Tools pengujian yang digunakan pada proyek EventKu:

- **Dokumentasi Postman produksi:** impor [koleksi API lengkap](docs/postman/EventKu_Production_API_postman_collection.json) untuk melihat 50 operasi API di URL Vercel, termasuk contoh request, respons, dan kebutuhan autentikasi. Isi token akun uji untuk request yang memerlukannya.
- **Smoke test produksi:** jalankan [koleksi pemeriksaan Vercel](docs/postman/EventKu_Production_Smoke_postman_collection.json) tanpa memilih environment lokal. Koleksi memeriksa kesehatan layanan, kategori, dan katalog event.
- **Postman QA lokal:** gunakan [koleksi QA](docs/postman/EventKu_API_QA_postman_collection.json) bersama [environment EventKu Local](docs/postman/EventKu_Local.postman_environment.json) untuk skenario yang membuat atau mengubah data.
- **Jest & Supertest:** unit test, security test, kontrak API, 61 skenario UAT API + 17 retest defect, dan pengukuran *code coverage* backend.
- **Vitest:** unit test layanan, utilitas WIB/kalender, dan state autentikasi frontend.
- **Playwright (Chromium):** pengujian regresi UI responsif (320/360/1440 px), demo E2E multi-peran, serta verifikasi integrasi dan situs produksi live.

### 3. Git Commit Convention

Tim menggunakan format commit berikut:

| Prefix | Penggunaan | Contoh |
|---|---|---|
| `feat` | Menambahkan fitur | `feat: menambahkan fitur login` |
| `fix` | Memperbaiki bug | `fix: memperbaiki validasi login` |
| `test` | Menambahkan/perbaiki testing | `test: menambahkan test API login` |
| `docs` | Perubahan dokumentasi | `docs: memperbarui README` |
| `refactor` | Perubahan struktur kode | `refactor: merapikan service auth` |

Contoh:

```bash
git commit -m "feat: menambahkan fitur login"
git commit -m "test: menambahkan unit test authentication"
git commit -m "fix: memperbaiki validasi password"
```
