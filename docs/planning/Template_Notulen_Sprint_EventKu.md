# Rekap Pelaksanaan Sprint (Disusun dari Ekspor Jira SCRUM & Retrospektif) — EventKu

**Acuan Laporan:** Subbab 2.2 dan Lampiran D  
**Sumber Data Asli:**
- Ekspor resmi Jira: `docs/planning/jira_export_scrum.csv` (diekspor 9 Desember 2026; **66/66 tiket `Done`**)
- Retrospektif penutupan: `docs/reports/BAST_dan_Retrospective_EventKu.md` (4 Desember 2026)
- Catatan implementasi mingguan: `docs/implementation/bambang/week9-11/` hingga `week16/`, `docs/implementation/audrey/`, dan `docs/implementation/EventKu_Week8-15_Alexa.docx`

> **Catatan Kejujuran Dokumen:** Dokumen ini adalah **rekap pelaksanaan sprint yang disusun dari bukti artefak nyata** (tanggal tiket Jira, hasil *commit* mingguan, dan retrospektif 4 Desember 2026), bukan transkrip notulen rapat terpisah per pertemuan.

---

## Ringkasan Pelaksanaan Sprint (Berdasarkan Ekspor Jira & Artefak Mingguan)

| Sprint / Tiket Jira | Rencana Jadwal | Tanggal Tercatat di Jira (Dibuat – Selesai) | Sasaran & Realisasi Utama | Catatan Retrospektif (BAST 4 Des 2026) |
| --- | --- | --- | --- | --- |
| **Sprint 0** (`SCRUM-1`, `SCRUM-2`) | Minggu 1–4 | 6 Sep – 16 Okt 2026 *(board aktif 6–20 Sep 2026)* | *Project Charter*, Justifikasi SDLC, SRS v2, *Product Backlog* v1, dan *Tugas 1 RPL* (Edlink Nilai 100). | Ketimpangan beban sprint terdeteksi lebih awal dari estimasi poin backlog. |
| **Sprint 1** (`SCRUM-7`) | Minggu 10–11 | 10 Nov – 24 Nov 2026 | Fondasi sistem, autentikasi PBKDF2 + JWT + tabel `sessions`, RBAC 3 peran, guard rute frontend, dan PR #1 autentikasi Bearer. | Integrasi kontrak OpenAPI 3.0 menjaga keselarasan frontend–backend; perlunya disiplin *review* PR sebelum *merge*. |
| **Sprint 2** (`SCRUM-8`) | Minggu 12 | 10 Nov – 24 Nov 2026 | Katalog publik + pencarian/filter, pengajuan event + unggah poster, antrean moderasi Admin, dan transaksi RSVP atomik. | Pembaruan status tiket Jira perlu disinkronkan segera saat fitur selesai di GitHub. |
| **Sprint 3** (`SCRUM-9`, `SCRUM-15`) | Minggu 13–16 | 10 Nov – 4 Des 2026 | Kalender bulanan WIB, notifikasi & pengingat H-1, ekspor CSV peserta, perbaikan `BUG-01`/`BUG-02`, UAT 5/5, serta deployment Vercel + Cloudflare Workers + Neon. | Adaptasi *reverse proxy* Vercel menuntaskan blokir DNS seluler; tindak lanjut pascarilis mencakup `DEF-02` dan backup harian `db-backup.yml`. |

## Status Ekspor Jira

- **Berkas ekspor:** `docs/planning/jira_export_scrum.csv` (diekspor 9 Desember 2026)
- **Ringkasan tiket:** **66/66 `Done`** (`49 Story`, `9 Task`, `8 Subtask` — Bambang `30`, Audrey `29`, Alexa `5`, Dustin `2`).
