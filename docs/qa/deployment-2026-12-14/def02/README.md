# DEF-02 · Pengukuran ulang produksi pada 14 Desember 2026

## Hasil terbaru · Worker dekat Neon

**P95 katalog memenuhi batas 500 ms pada gabungan dua pengukuran baca produksi.** Versi d90f655a-7816-44d4-bea0-fc87e30f891f aktif 100% mulai 16.15 WIB. Penempatan mengikuti AWS us-east-2 pada Neon. Semua 120 respons mencatat remote-ORD, sebelumnya local-SIN. Tidak ada migrasi database atau perubahan kebijakan cache.

| Jalur | p95 sebelumnya (20) | p95 putaran 1 (20) | p95 putaran 2 (40) | p95 gabungan (60) | >500 ms |
|---|---:|---:|---:|---:|---:|
| Vercel | 1.139,73 | 500,14 | 411,74 | 477,17 | 1/60 |
| Workers | 759,87 | 505,58 | 327,84 | 425,51 | 2/60 |

Durasi dalam milidetik. Semua permintaan berhasil. Putaran kedua ditambahkan setelah putaran pertama sedikit melampaui target. Persentil gabungan dihitung dari seluruh sampel mentah dengan interpolasi linier. Durasi akses database p95 sebesar 60,45 ms lewat Vercel dan 62,20 ms lewat Workers. P95 /health naik dari 173,79 menjadi 344,08 ms lewat Vercel dan dari 192,38 menjadi 292,31 ms lewat Workers. Pemeriksaan API 3/3 dan tampilan 8/8 lulus.

Batas kesimpulan DEF-02 tetap satu pengguna virtual dengan jeda dua detik dan katalog kosong. Pengujian ini belum memverifikasi beban 50 pengguna, operasi tulis, atau data yang mewakili pemakaian nyata. Ukuran sampel awal dan akhir berbeda.

Data mentah tersedia di ord.json dan ord2.json. Jalankan node combine.mjs dari folder ini untuk menghitung ulang. Perintah pengujian dari root proyek berikut menghasilkan dua kelompok sampel.

~~~text
k6 run --quiet --no-usage-report --log-format raw scripts/tc22/deployment-read.js
k6 run --quiet --no-usage-report --log-format raw -e CATALOG_ROUNDS=40 scripts/tc22/deployment-read.js
~~~

Riwayat di bawah mencatat kondisi sebelum perubahan lokasi Worker.

## Deployment pertama pukul 16.10 WIB

Versi 440c5df6-2841-4af6-b4d9-8e20905768e3 menggantikan 6600907e-7e8e-4d8e-ab2f-f8510b4215b9 pada Worker produksi. Akses akun tim berhasil melalui profil Wrangler eventku. Seluruh 123 tes backend lokal lulus. Sesudah deployment, 3/3 pemeriksaan API dan 8/8 pemeriksaan tampilan produksi lulus.

| Jalur | Median katalog (ms) | p95 katalog (ms) | Katalog >500 ms |
|---|---:|---:|---:|
| Vercel | 368,92 | 1.139,73 | 8/20 |
| Workers | 292,40 | 759,87 | 3/20 |

Semua GET katalog valid dan katalog masih kosong. Pada seluruh 11 respons yang melampaui 500 ms, durasi pemanggilan database sendiri mencapai 675–931 ms. Durasi ini meliputi komunikasi Worker dengan Neon dan eksekusi SQL. Sampel kecil ini belum membuktikan dampak kausal perubahan kode. DEF-02 tetap terbuka. Periksa lokasi komputasi Neon dan waktu eksekusi SQL sebelum mengubah penempatan Worker. Data sesudah deployment tersedia dalam live.json.

## Sebelum deployment
 Sebanyak 40 GET katalog dan 40 GET /health berhasil. Satu pengguna virtual k6 mengakses setiap jalur 20 kali secara bergantian. Katalog berisi 0 event. Jeda katalog 2 detik dan jeda /health 1 detik. Kedua pengujian dijalankan terpisah.

| Jalur | Median katalog (ms) | p95 katalog (ms) | Katalog >500 ms | p95 /health (ms) |
|---|---:|---:|---:|---:|
| Vercel | 352,36 | 1.068,10 | 6/20 | 173,79 |
| Workers | 341,10 | 880,89 | 4/20 | 192,38 |

Semua respons katalog mencatat penempatan local-SIN. Jalur /health tidak mengakses database. Selisih waktu menunjukkan perlunya memeriksa akses Neon dan pemrosesan katalog. Pengukuran ini belum mengisolasi penyebab dan belum mencakup beban 50 pengguna.

Pada kode yang diuji, kueri mengambil hanya kolom yang diperlukan katalog. Header Server-Timing mengukur durasi pemanggilan database termasuk perjalanan jaringan. Cache-Control tetap no-store.

Untuk menguji ulang, jalankan dari root proyek dan bandingkan serverTiming dengan waiting pada setiap sampel. Skrip katalog mengembalikan status gagal bila p95 mencapai 500 ms atau lebih.

~~~text
k6 run --quiet --no-usage-report --log-format raw scripts/tc22/deployment-read.js
k6 run --quiet --no-usage-report docs/qa/deployment-2026-12-14/def02/health.js
~~~

Berkas results.json memuat sampel katalog dan ringkasan kedua pengujian. Pada metrik failures, rate 0 berarti tidak ada kegagalan.
