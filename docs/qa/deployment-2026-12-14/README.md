# Verifikasi produksi EventKu · 14 Desember 2026

Chromium lulus pada 8 kombinasi halaman dan lebar layar. Skrip smoke menjalankan tiga GET berdasarkan koleksi Postman produksi dan memeriksa respons. Tiga kategori terdaftar, tetapi tidak ada kegiatan publik saat pengujian.

| Jalur katalog | Jumlah | Median | p95 | Di atas 500 ms |
|---|---:|---:|---:|---:|
| Vercel | 20 | 359,95 ms | 1.050,18 ms | 6 |
| Workers | 20 | 329,49 ms | 799,38 ms | 3 |

Semua respons HTTP 200. Keduanya melampaui target p95 500 ms pada sampel ini. k6 1.7.1 memakai satu pengguna virtual dengan jeda dua detik dan urutan jalur dibalik tiap putaran. Durasi HTTP mencakup pengiriman, penantian, dan penerimaan respons. Waktu JSON memakai UTC. Nilai failures.rate adalah tingkat kegagalan. Nilai failures.fails pada Rate k6 menghitung kejadian saat kondisi gagal bernilai salah.

Data mentah ada di catalog.json dan checks.json. Tidak ada login, operasi tulis, atau pengujian beban 50 pengguna di produksi. Sampel kecil dan katalog kosong membatasi kesimpulan. TC-22 lokal dan pengukuran ini memiliki profil berbeda. DEF-02 masih terbuka.

Jalankan dari direktori proyek dengan k6, Node.js dan Chromium Playwright terpasang. Gunakan folder keluaran baru.

```text
node scripts/tc22/deployment-smoke.cjs hasil-baru
k6 run --quiet --no-usage-report --log-format raw scripts/tc22/deployment-read.js
```
