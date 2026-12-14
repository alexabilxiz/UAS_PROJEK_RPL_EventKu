# DEF-02 · Perbandingan katalog lokal pada 14 Desember 2026

Dua versi dijalankan bergantian pada komputer yang sama dengan urutan A, B, B, A. A memakai kode dan skema 3c01ccd sebelum optimasi. B memakai kode dan skema yang disertakan bersama berkas ini. Setiap pengujian menyiapkan PostgreSQL 18 lokal baru dengan 4.241 kegiatan, 82 pengguna dan 4.119 pendaftaran sintetis. Tiap putaran menjalankan 50 pengguna virtual selama 30 detik dengan jeda satu detik per pengguna. Tidak ada lalu lintas ke produksi.

|Putaran|Versi|Mulai WIB|Permintaan|p95 ms|p99 ms|Gagal|
|---|---|---|---:|---:|---:|---:|
|A1|3c01ccd|18:37:12|1.500|15,95|117,27|0|
|B1|Revisi|18:37:50|1.500|3,62|107,76|0|
|B2|Revisi|18:38:28|1.500|3,88|116,76|0|
|A2|3c01ccd|18:39:07|1.500|5,80|116,40|0|

Semua respons GET /api/v1/events?page=1&limit=20 mengembalikan HTTP 200, 20 kegiatan dan total 258. Untuk metrik k6 catalog_failure, nilai true berarti galat. Gunakan rate sebagai rasio galat. Kedua hasil p95 versi revisi lebih rendah dari kedua hasil versi awal dan memenuhi ambang 500 ms. Variasi antarputaran membatasi estimasi besar dampak. Ini membandingkan dua versi lengkap di loopback. Data dan kondisi jaringan pengukuran historis 1,48 detik tidak tersedia untuk reproduksi.

## Reproduksi

Gunakan riwayat Git yang memuat 3c01ccd, Node.js, dependensi backend, Python 3, k6 dan PostgreSQL 18 di PATH. Jalankan di direktori proyek. Gunakan nama hasil yang belum ada.

```text
python scripts/tc22/run.py A1.json --profile catalog --baseline
python scripts/tc22/run.py B1.json --profile catalog
python scripts/tc22/run.py B2.json --profile catalog
python scripts/tc22/run.py A2.json --profile catalog --baseline
```

## Bukti pelengkap

- [Hasil lokal dan batas pembandingan](TC-22-verifikasi.md)
- [Uji terisolasi dengan 50 pengguna virtual](TC22-staging-2026-12-14/README.md)
- [Pemeriksaan produksi](deployment-2026-12-14/README.md)
- [TC-26, tujuh simulasi lokal](TC-26-simulasi-lokal.json) dan [metadata ekspor manual](TC-26-run-11.json). Status masih sebagian sampai tersedia tiga hari pencadangan terjadwal dan satu pemulihan terisolasi.
