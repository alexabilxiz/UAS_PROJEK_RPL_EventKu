# TC-22 dan DEF-02 — Uji beban terisolasi, 14 Desember 2026

Semua alur memenuhi ambang p95 tanpa kegagalan. Pada uji khusus katalog, p95 mencapai 329,71 ms dari 2.338 permintaan. Jumlah 1.368 pengajuan dan 1.592 pendaftaran sesuai dengan data akhir. Tidak ada kuota terlampaui, selisih kursi atau pendaftaran ganda.

## Hasil k6 1.7.1

| Profil | Operasi | VU | Sampel | Median (ms) | p95 (ms) | p99 (ms) | Batas p95 (ms) | Gagal | Status |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|
| Campuran | Katalog | 15 | 3474 | 289,94 | 327,60 | 419,17 | 500 | 0 | Lulus |
| Campuran | Peserta | 10 | 1287 | 331,27 | 380,57 | 551,20 | 500 | 0 | Lulus |
| Campuran | Draf dan pengajuan | 12 | 1368 | 631,19 | 684,36 | 818,45 | 1000 | 0 | Lulus |
| Campuran | Kirim draf saja¹ | 12 | 1368 | 312,69 | 346,92 | 381,38 | 1000 | 0 | Lulus |
| Campuran | Pendaftaran | 13 | 1592 | 437,93 | 574,47 | 666,66 | 1000 | 0 | Lulus |
| Katalog | Katalog | 50 | 2338 | 290,53 | 329,71 | 392,28 | 500 | 0 | Lulus |

¹ Langkah kirim draf sudah termasuk dalam alur pengajuan. Waktu pengajuan adalah jumlah durasi HTTP POST draf dan PATCH pengiriman. Jangan menghitungnya dua kali sebagai iterasi.

Pengujian campuran berlangsung lima menit dengan 50 pengguna virtual (VU) dan menghasilkan 9089 permintaan HTTP. Uji khusus katalog berlangsung satu menit dengan 50 VU dan menghasilkan 2338 permintaan. Total kegagalan HTTP sebanyak 0. Durasi HTTP k6 mencakup pengiriman, penantian dan penerimaan respons. Pengguna menunggu satu detik setelah membaca katalog dan dua detik untuk alur lain. Katalog harus mengembalikan 20 dari 258 kegiatan. Daftar peserta harus memuat total 25. Skrip memeriksa status draf, pengajuan dan pendaftaran. Pada metrik gagal, passes menghitung kondisi gagal yang bernilai benar.

## Lingkungan dan data

Worker sementara versi dd899276-66ec-4537-89dc-a9475848a0a4 menjalankan backend EventKu dengan pemeriksaan akses khusus pengujian. Cloudflare menggunakan penempatan aws:us-east-2. Respons awal menunjukkan remote-ORD. Database Neon PostgreSQL 18.7 (1a43115) terpisah memakai koneksi pooler. Akses langsung ke Worker tidak melewati Vercel. Tidak ada cron pada Worker uji. Versi backend menggunakan revisi 7275f82 dengan perubahan kueri katalog dalam berkas catalog.patch.

Data sintetis awal mengikuti scripts/tc22/runner.mjs dengan 82 pengguna, 4.241 kegiatan dan 4.119 pendaftaran. Setelah uji terdapat 1368 draf baru, 1368 pengajuan menunggu moderasi dan 1592 pendaftaran baru. Pemeriksaan menemukan 0 kegiatan melebihi kuota, 0 selisih jumlah kursi dan 0 pasangan pendaftar dan kegiatan ganda.

## Batas interpretasi

Hasil berlaku untuk Worker dan proyek Neon sementara. Perbedaan lingkungan, data dan durasi uji awal membatasi perbandingan dengan p95 1,48 detik. Kapasitas produksi dengan 50 pengguna melalui Vercel belum diukur. Bukti ini tidak menggantikan pengukuran produksi satu pengguna atau pengujian lokal.

## Berkas bukti

steady.json dan catalog50.json memuat ringkasan k6. run.txt mencatat waktu WIB dan kode keluar. Kode 99 menandai ambang yang tidak terpenuhi. integrity.json memuat pemeriksaan verify.sql. staging.js merupakan arsip skrip yang dijalankan. Alamat uji sudah dinonaktifkan. Kredensial dan token sesi tidak disertakan. Untuk mengulang pengujian, gunakan sumber daya uji baru, buat ulang data dan token sintetis, lalu sesuaikan alamat Worker dan kunci akses khusus uji.
