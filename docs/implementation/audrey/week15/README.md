# Week 15 — Dokumentasi Backend dan Alur Produksi

## 1. Lingkungan produksi

- Aplikasi utama: [EventKu di Vercel](https://eventku-ukwms.vercel.app)
- Backend: [Cloudflare Workers](https://uas-projek-rpl-eventku.yuhugelo4.workers.dev)
- Database: Neon PostgreSQL
- Referensi API: [Swagger UI](https://eventku-ukwms.vercel.app/api-docs/)
- Health check: `/health`

Rincian deployment tersedia pada [catatan verifikasi Week 15](../../bambang/week15/evidence/verification.md).

## 2. Bukti alur produksi

| Pengujian | Hasil dan cakupan bukti |
|---|---|
| [UAT-03 pada 4 Desember](../../../qa/uat-03/) | Dustin, koordinator proyek, menguji moderasi pada situs produksi utama. Tangkapan layar menunjukkan pengajuan, persetujuan dan penolakan, lalu event yang disetujui tampil di katalog. |
| [Simulasi Week 15 pada 5 Desember](../../../qa/simulasi-week15/) | Simulasi di situs produksi utama menunjukkan event tayang, jumlah peserta terdaftar berubah dari 0/100 menjadi 1/100, daftar peserta dan ekspor CSV, pembatalan RSVP, serta event uji diturunkan dari katalog. Pengajuan dan persetujuan tidak difoto pada sesi ini. Tangkapan layar pembatalan menampilkan konfirmasi berhasil. Sisa kuota setelah pembatalan tidak terekam. |
| [BK-15 pada 3 Desember](../../bambang/week15/evidence/verification.md#pemeriksaan-detail-event-dan-alur-rsvp-produksi-3-desember-2026) | Pada event uji berkapasitas 20 di URL Cloudflare Workers, kuota tersedia berubah dari 19 menjadi 18 setelah RSVP, lalu kembali ke 19 setelah mahasiswa membatalkan RSVP. |
| Demo lokal Week 15 | [Sebelum RSVP](../../bambang/week15/evidence/demo-week15-sebelum-rsvp.png), [sesudah RSVP](../../bambang/week15/evidence/demo-week15-sesudah-rsvp.png), dan [sesudah pembatalan](../../bambang/week15/evidence/demo-week15-sesudah-batal.png) menunjukkan kuota tersedia berubah dari 1 menjadi 0, lalu kembali ke 1. |

Rekap UAT dan simulasi produksi tersedia di Bagian 23 [Laporan Akhir Kelompok IV](../../../reports/EventKu_Laporan_Akhir_Kelompok_IV.pdf).

## 3. Dokumentasi backend

[README backend](../../../../backend/README.md) menjelaskan cara menjalankan pengujian dan batasan `pg-mem`. [Catatan verifikasi Week 15](../../bambang/week15/evidence/verification.md) mencatat hasil terbaru tim, termasuk 64 tes Jest, coverage, dan uji integrasi PostgreSQL 18.1 lokal. Daftar endpoint produksi, termasuk `POST /auth/logout`, tersedia di [Swagger UI](https://eventku-ukwms.vercel.app/api-docs/).
