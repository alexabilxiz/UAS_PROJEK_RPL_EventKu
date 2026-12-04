# Berita Acara Serah Terima (BAST) & Project Retrospective — EventKu

**Mata Kuliah:** INF300 Rekayasa Perangkat Lunak (Semester Gasal 2026/2027)  
**Kelompok:** Kelompok IV — S1 Informatika, Fakultas Teknik UKWMS  
**Tanggal Penutupan Proyek:** 4 Desember 2026  
**Versi Rilis Final:** `v1.0.0` (branch `main`, Repositori `alexabilxiz/UAS_PROJEK_RPL_EventKu`)

---

## Bagian I — Berita Acara Serah Terima (BAST)

Pada hari ini, **4 Desember 2026**, Kelompok IV menyatakan bahwa pengembangan perangkat lunak **EventKu — Website Kumpulan dan Pendaftaran Event Kampus** telah diselesaikan sesuai ruang lingkup prioritas *Must* pada SRS v2 dan diserahterimakan beserta seluruh artefak berikut:

| No | Artefak / Deliverable | Lokasi / Tautan | Status |
|---|---|---|---|
| 1 | **Aplikasi Produksi Utama (Frontend + Proxy API)** | https://eventku-ukwms.vercel.app | Live (`20/20` smoke test lulus, Wi-Fi & seluler XL) |
| 2 | **Backend API, Cron Trigger, & URL Cadangan** | https://uas-projek-rpl-eventku.yuhugelo4.workers.dev | Live (`Version ID f4879fc2...`) |
| 3 | **Dokumentasi API Interaktif (OpenAPI 3.0)** | `/api-docs/`, `docs/openapi.yaml`, & Fern Docs | Live (50/50 operasi selaras) |
| 4 | **Source Code Final (Tagged Release)** | https://github.com/alexabilxiz/UAS_PROJEK_RPL_EventKu (`v1.0.0`) | Lengkap & ter-tag |
| 5 | **Laporan Akhir Kelompok IV (PDF & LaTeX)** | `docs/reports/EventKu_Laporan_Akhir_Kelompok_IV.pdf` | Final UAS (teraudit) |
| 6 | **Laporan Pengujian & Bukti UAT (5/5 Skenario)** | `docs/reports/test_eventku.pdf` & `docs/qa/uat-03/` | 5/5 UAT berhasil (*Diterima dengan catatan*) |
| 7 | **Desain UI Figma (UTS 9 Layar & As-Built 5 Layar)** | Figma UTS (`msefrhl4aO32NFpVU4MRlo`) & As-Built (`MFsGfDpgd9SYjqdvOXsIQ3`) | Tersedia |
| 8 | **Diagram Arsitektur Final & ERD 17 Tabel** | `docs/reports/figures/arsitektur_produksi_final.png` & `erd_aktual_17_tabel_revisi.pdf` | Final *As-Built* |
| 9 | **Slide Presentasi UAS & Panduan Demo** | `docs/presentations/EventKu_UAS_Kelompok_IV.pptx` & `docs/implementation/bambang/week16/README.md` | Siap tampil |
| 10 | **Manajemen Proyek Jira** | https://eventku.atlassian.net/ (`SCRUM`) | **66/66 tiket `Done`** |

### Keputusan Penerimaan Akhir
**Status:** **Diterima dengan catatan** (disetujui tim untuk demonstrasi dan rilis terbatas UAS).  
**Ringkasan Verifikasi:** 61/61 skenario UAT API lulus, 17/17 retest defect lulus, 64/64 tes Jest backend (coverage 93,64% Stmts), 73/73 tes Vitest frontend, 36 + 4 tes Playwright, 6/6 integrasi lokal PostgreSQL 18.1 (termasuk 8 RSVP paralel untuk 1 kursi), k6 load test 50 VU lulus (p95 1,48 dtk, 0% error), pengukuran simulasi **4G standar** lulus `NFR-PERF-01` (`/` 2,04 dtk, `/events` 0,75 dtk ≤ 3 dtk), 20/20 pemeriksaan produksi Vercel lulus, workflow backup harian `.github/workflows/db-backup.yml` (retensi 30 hari) + Neon PITR 6 jam tersedia, feature flag `VITE_SHOW_DEMO_ACCOUNTS` terpasang di login, dan 5/5 skenario UAT pengguna berhasil tanpa bug kritis/tinggi terbuka.  
**Catatan Terbuka Pascarilis:** (1) UAT-03 didokumentasikan melalui 12 tangkapan layar tanpa formulir nama penguji; (2) pengaktifan ekspor backup harian GitHub Actions tinggal mengisi `secrets.DATABASE_URL` pada Settings repositori; (3) optimasi beban >50 VU (`DEF-02`) dicatat sebagai tindak lanjut pascarilis.

### Tim Penyerah (Kelompok IV)

| Nama Anggota | NRP | Peran | Status Serah Terima |
|---|---|---|---|
| Dustin Pranata Wangsawidjaja | 5803024021 | Project Manager & Business Analyst | Disetujui |
| Bambang Herlambang | 5803024019 | System Architect & Frontend Developer | Disetujui |
| Audrey Elizabeth Gracesia | 5803024014 | Backend & UI/UX Developer | Disetujui |
| Alexa Bilxiz Aulia | 5803024023 | QA & DevOps | Disetujui |

---

## Bagian II — Project Retrospective (Minggu 1–16)

### 1. Hal yang Berjalan Baik (*What Went Well*)
- **Arsitektur Modular Monolith + Kontrak OpenAPI 3.0** menjaga integrasi frontend dan backend tetap bersih (50/50 operasi selaras tanpa *drift*).
- **Pengujian berlapis dan otomatis** (Jest, Vitest, Playwright, PG 18.1, k6) berhasil menemukan dan menutup 2 temuan penting (`BUG-01` logout server dan `BUG-02` verifikasi penyelenggara `pending`) sebelum UAT.
- **Adaptasi deployment produksi** dengan memasang **Vercel Edge** sebagai frontend utama + *reverse proxy* `/api/*` di depan **Cloudflare Workers + Neon** berhasil menuntaskan kendala blokir DNS `*.workers.dev` di operator seluler Indonesia (XL).

### 2. Tantangan & Pembelajaran (*What Could Be Improved*)
- **Proses Pull Request & Review (Minggu 12):** sebagian integrasi sempat dilakukan lewat commit langsung ke `main` untuk mengejar tenggat; ke depan wajib menerapkan *branch protection* & review PR sebelum merge.
- **Sinkronisasi status Jira berkala:** pembaruan status tiket di Jira sempat tertinggal dibanding progres kode di GitHub; ke depan tiket harus dipindahkan segera saat PR di-merge.
- **Konsistensi lingkungan UAT & formulir:** formulir UAT sebaiknya mencatat URL aplikasi secara eksplisit dan mencakup semua skenario peran (termasuk Admin UAT-03) sejak hari pertama pengujian.

### 3. Rekomendasi Pengembangan Lanjutan (*Action Items*)
1. Meningkatkan paket Neon PostgreSQL atau menambah *scheduled pg_dump* harian agar memenuhi retensi harian `NFR-REL-02`.
2. Mengoptimalkan kueri/caching katalog jika beban pengguna serentak melampaui 50 VU (`DEF-02`).
3. Menambahkan *custom domain* kampus (mis. `eventku.ukwms.ac.id`) dan mengaktifkan CI/CD otomatis lintas frontend–backend.
