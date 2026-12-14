# TC-22 · Uji ulang API EventKu

**14 Desember 2026 WIB · Lulus pada profil lokal Subbab 3.3 · [Perbandingan dua versi DEF-02](DEF02-banding.md)**

SRS NFR-PERF-02 menetapkan batas p95 sebesar 500 ms untuk operasi baca dan 1.000 ms untuk tulis. Persentil ke-95 adalah waktu yang tidak dilampaui oleh sekitar 95% sampel. Keempat alur memenuhi batas pada kedua profil tanpa kegagalan yang terukur. Hasil ini berlaku pada lingkungan uji lokal.

## Pengukuran

| Profil | Alur | Sampel | Rerata (ms) | p95 (ms) | p99 (ms) | Batas p95 (ms) | Gagal |
|---|---|---:|---:|---:|---:|---:|---:|
| Stabil | Katalog | 4485 | 3,12 | 4,71 | 8,95 | 500 | 0 |
| Stabil | Daftar peserta | 1500 | 7,78 | 9,89 | 27,17 | 500 | 0 |
| Stabil | Draf dan pengajuan | 1780 | 24,54 | 34,27 | 45,18 | 1000 | 0 |
| Stabil | Pendaftaran | 1940 | 14,48 | 30,52 | 39,76 | 1000 | 0 |
| Stabil | Kirim draf saja¹ | 1780 | 10,21 | 17,02 | 22,31 | 1000 | 0 |
| Bertahap | Katalog | 4528 | 2,11 | 3,00 | 3,37 | 500 | 0 |
| Bertahap | Daftar peserta | 1500 | 14,52 | 49,62 | 128,00 | 500 | 0 |
| Bertahap | Draf dan pengajuan | 750 | 38,67 | 59,28 | 152,18 | 1000 | 0 |
| Bertahap | Pendaftaran | 750 | 15,61 | 61,56 | 134,08 | 1000 | 0 |
| Bertahap | Kirim draf saja¹ | 750 | 16,17 | 29,69 | 41,21 | 1000 | 0 |

¹ Kirim draf adalah bagian dari alur pengajuan. Setiap sampel pengajuan menjumlahkan durasi HTTP pembuatan draf dan pengiriman ke antrean moderasi. Durasi keputusan admin berada di luar pengukuran. Jangan menjumlahkan sampel kirim draf dan sampel alur lengkap.

- **Beban stabil** (15:27:26–15:32:28 WIB termasuk persiapan). k6 menjalankan 50 pengguna virtual selama lima menit bersamaan. Sebanyak 15 pengguna membaca katalog, 10 membaca daftar peserta, 12 mengajukan kegiatan dan 13 mendaftar. Pengguna katalog menunggu satu detik setelah setiap iterasi. Pengguna lain menunggu dua detik.
- **Beban bertahap** (15:22:45–15:27:00 WIB termasuk persiapan). Katalog naik dari 1 ke 50 pengguna dalam 30 detik, bertahan 60 detik lalu turun selama 30 detik. Setelah jeda lima detik, 50 pengguna membaca daftar peserta selama satu menit. Setelah jeda lima detik berikutnya, 25 pengguna mengajukan kegiatan dan 25 mendaftar selama satu menit.
- **Lingkungan**. Windows, Node.js 22.16.0, PostgreSQL 18.1, k6 1.7.1. Server Express dan klaster sementara hanya menerima koneksi melalui loopback. Pembatasan laju dinonaktifkan di proses uji. Kedua skenario memakai database baru dengan 4.241 kegiatan (258 disetujui), 82 pengguna dan 4.119 pendaftaran sintetis. Kode backend, skema serta manifest dependensi cocok dengan [versi GitHub yang diperiksa](https://github.com/alexabilxiz/UAS_PROJEK_RPL_EventKu/tree/1c588446dd809bb052932ec5474e86bfffc38854/backend).
- **Pemeriksaan respons**. Katalog harus menampilkan 20 dari 258 kegiatan. Daftar peserta harus memuat total 25 peserta. Pembuatan draf harus menghasilkan HTTP 201, pengiriman HTTP 200 dengan status menunggu moderasi dan pendaftaran HTTP 201. Durasi diambil dari metrik HTTP k6. Pada berkas JSON, metrik kegagalan menerima nilai benar ketika permintaan gagal. Gunakan nilai `failed.rate` untuk proporsi kegagalan. Nilai `failed.passes` menghitung kejadian gagal.

## Batas pembandingan

[Arsip QA, bagian 5.1](../reports/test_eventku.pdf) mencatat 1.710 iterasi dan p95 katalog 1,48 detik. Durasi tiap tahap, skrip awal, kondisi jaringan dan salinan data saat pengukuran belum dapat dipastikan. Uji baru mengikuti skrip pelengkap 7 Desember dan profil stabil dalam laporan. Tim belum bisa menyimpulkan besarnya perbaikan terhadap 1,48 detik. [Perbandingan terkontrol](DEF02-banding.md) mengukur dua versi pada data lokal yang sama. Untuk pembandingan langsung, ulangi kedua versi pada lingkungan dan data yang sama dengan arsip.

## Reproduksi

Dari direktori utama proyek dengan dependensi backend terpasang, gunakan Python 3, utilitas PostgreSQL 18, Node.js dan k6. Pilih berkas hasil baru untuk setiap eksekusi.

```text
python scripts/tc22/run.py hasil-bertahap.json --profile staged
python scripts/tc22/run.py hasil-stabil.json --profile steady
```

[Hasil stabil](TC-22-steady.json) · [Hasil bertahap](TC-22-staged.json) · [Skrip pengujian](../../scripts/tc22/k6-api-submit.js)
