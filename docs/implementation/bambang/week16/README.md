# Implementasi Bambang Minggu 16 — Final Check Produksi & Demo Presentasi UAS

Bambang Herlambang · 5803024019 · System Architect & Frontend Developer · 4 Desember 2026

Halaman 17 *Rincian Pekerjaan Individu Mingguan - Proyek EventKu* menugaskan Bambang untuk melakukan **final check arsitektur & frontend di production** serta **menyiapkan & mempresentasikan demo aplikasi bagian frontend/arsitektur** pada presentasi akhir UAS (bobot 30%).

---

## 1. Final Check Arsitektur & Frontend Produksi

| Pemeriksaan | Target | Status |
|---|---|---|
| **URL Produksi Utama (Vercel)** | https://eventku-ukwms.vercel.app (`dpl_CVYWDdYpRH4PY8A7JiTFEVpYtRRe`) | **Lulus (20/20 smoke test live)** |
| **Akses Jaringan Nyata** | Wi-Fi kampus/IndiHome & Data Seluler XL (bebas blokir DNS `*.workers.dev`) | **Lulus** |
| **Reverse Proxy Same-Origin** | `vercel.json` meneruskan `/api/*` & `/health` ke Cloudflare Workers | **Lulus (`200 OK`, tanpa error CORS)** |
| **Backend API & Cadangan** | https://uas-projek-rpl-eventku.yuhugelo4.workers.dev + Swagger UI `/api-docs/` | **Lulus** |
| **Cron Trigger (`*/5 * * * *`)** | `runScheduledJobs()` — auto-selesai lewat `end_at` & pengingat H-1 | **Aktif** |
| **Database Produksi** | Neon PostgreSQL (17 tabel, UUID, TLS, *Point-in-Time Restore* 6 jam) | **Aktif** |
| **Responsif & Bebas Error** | `360 px` & `1440 px` pada `/events`, `/events/calendar`, `/login` | **0 overflow, 0 `pageerror`** |
| **Unit & E2E Lokal** | Vitest `73/73`, Jest `64/64`, Playwright `36 + 4`, Integrasi PG 18.1 `6/6` | **Lulus 100%** |
| **Dokumentasi & Laporan** | PDF Laporan Akhir (`bfe55e9`), Diagram `BK-13`, ERD `BK-14`, Figma *As-Built* | **Teraudit & Final** |
| **Pelacakan Jira** | `eventku.atlassian.net` (`SCRUM`) | **66/66 tiket `Done` (30/30 Bambang)** |

---

## 2. Skenario Demo Live UAS (5 Menit — Lintas 3 Peran)

Buka **https://eventku-ukwms.vercel.app/login** (sudah dilengkapi tombol isi cepat **Mahasiswa**, **Penyelenggara**, **Admin**):

1. **Menit 0:00–1:00 — Arsitektur & Katalog Publik (`/events` & `/events/calendar`)**
   - Tunjukkan katalog publik tanpa login, pencarian kata kunci, filter kategori/tanggal, dan kalender bulanan WIB.
   - Jelaskan singkat arsitektur produksi (`BK-13`): **Vercel Edge** (frontend utama + reverse proxy `/api/*` agar tembus data seluler) → **Cloudflare Workers** (Express API + Cron Trigger 5 menit + Swagger UI) → **Neon PostgreSQL** (17 tabel).
2. **Menit 1:00–2:15 — Alur Mahasiswa (Klik tombol cepat *Mahasiswa* → *Masuk*)**
   - Buka detail event, tunjukkan tampilan kuota tersisa (`terdaftar / kuota`), klik **Daftar Event** → status berubah menjadi *Anda sudah terdaftar di event ini* dan kuota berkurang 1.
   - Buka **Pendaftaran saya** (`/mahasiswa/pendaftaran`), klik **Batalkan pendaftaran** → konfirmasi → kembali ke detail event dan tunjukkan kuota bertambah kembali 1 secara atomik.
3. **Menit 2:15–3:30 — Alur Penyelenggara (Keluar → Klik tombol cepat *Penyelenggara* → *Masuk*)**
   - Tunjukkan dashboard penyelenggara (`/penyelenggara/event`), halaman **Ajukan event** (validasi waktu & unggah poster same-origin), serta halaman **Peserta** dengan tombol **Ekspor CSV**.
4. **Menit 3:30–4:30 — Alur Admin (Keluar → Klik tombol cepat *Admin* → *Masuk*)**
   - Buka **Moderasi event** (`/admin/moderasi`), tunjukkan validasi wajib alasan saat menolak, **Riwayat moderasi** (`/admin/moderasi/riwayat`), **Event tayang** (takedown), dan **Kelola pengguna** (`/admin/pengguna` — verifikasi penyelenggara `pending`).
5. **Menit 4:30–5:00 — Dokumentasi API & Kualitas**
   - Tunjukkan Swagger UI Live (`/api-docs/`), Fern Docs, hasil 5/5 UAT, dan responsif mobile `360 px` di Chrome DevTools.

---

## 3. Antisipasi Tanya Jawab Teknis (Q&A Dosen)

- **Kenapa frontend di Vercel dan backend di Cloudflare Workers?**
  Operator seluler Indonesia (mis. XL) memblokir DNS `*.workers.dev`. Dengan memasang frontend di Vercel (`eventku-ukwms.vercel.app`) dan *rewrite proxy* `/api/*` server-side di `vercel.json`, pengguna seluler hanya mengakses domain Vercel yang tidak diblokir sambil tetap memanfaatkan backend Workers & Neon.
- **Bagaimana mencegah *overbooking* saat banyak mahasiswa klik RSVP bersamaan?**
  Menggunakan transaksi atomik PostgreSQL (`UPDATE events SET reserved_seats = reserved_seats + 1 WHERE id = $1 AND reserved_seats < quota`) + constraint `UNIQUE(event_id, student_id)` — sudah terbukti pada uji konkurensi nyata 8 RSVP paralel untuk 1 kursi (`201=1`, `409=7`).
- **Apa fungsi Cloudflare Cron Trigger (`*/5 * * * *`)?**
  Menjalankan `runScheduledJobs()` tiap 5 menit di latar belakang untuk dua hal: mengubah event yang melewati `end_at` menjadi `selesai` (`US-14`), dan mengirim pengingat H-1 kepada peserta aktif (`US-31`, dicatat di `reminders_sent` agar tidak dobel).

---

## 4. Artefak Minggu 16

- **Slide Presentasi UAS:** [`docs/presentations/EventKu_UAS_Kelompok_IV.pptx`](../../../presentations/EventKu_UAS_Kelompok_IV.pptx)
- **Berita Acara Serah Terima (BAST) & Retrospective:** [`docs/reports/BAST_dan_Retrospective_EventKu.md`](../../../reports/BAST_dan_Retrospective_EventKu.md)
- **Laporan Akhir Final (PDF):** [`docs/reports/EventKu_Laporan_Akhir_Kelompok_IV.pdf`](../../../reports/EventKu_Laporan_Akhir_Kelompok_IV.pdf)
- **Figma Layar Tambahan (*As-Built UAS*):** https://www.figma.com/design/MFsGfDpgd9SYjqdvOXsIQ3
