# Peninjauan ulang perubahan EventKu

NFR-MAINT-01 mengharuskan perubahan melalui pull request dan peninjauan kode. PR #2, #4, dan #5 sudah digabungkan tanpa persetujuan formal yang tercatat di GitHub. Tinjauan ini mencatat pemeriksaan sesudah penggabungan. Tanggal dan status persetujuan lama tetap mengikuti riwayat GitHub.

## Ruang lingkup peninjauan

Buka perubahan asli melalui tautan berikut. Bandingkan temuan dengan kode pada dasar PR baru, commit `c8af1bd`.

- [ ] [PR #2 · Katalog dan pengujian](https://github.com/alexabilxiz/UAS_PROJEK_RPL_EventKu/pull/2/files). Periksa indeks katalog dalam `backend/db/schema.sql`, urutan hasil, dan bukti uji otorisasi serta tampilan ponsel.
- [ ] [PR #4 · Pemisahan akses data](https://github.com/alexabilxiz/UAS_PROJEK_RPL_EventKu/pull/4/files). Telusuri filter, jumlah hasil, dan batas tanggal dari `backend/src/routes/events.js` ke `backend/src/repositories/events.js`. Periksa konsistensi transaksi pendaftaran saat kursi terakhir diambil.
- [ ] [PR #5 · Perilaku setelah perubahan status, surel, dan penanganan insiden](https://github.com/alexabilxiz/UAS_PROJEK_RPL_EventKu/pull/5/files). Periksa urutan pengiriman notifikasi, pemulihan sandi, dan informasi yang masuk ke log. Cocokkan hasilnya dengan tes unit dan pengujian fitur opsional.
- [ ] Periksa empat kasus baru di `backend/tests/unit/catalog-flow.test.js`. Pastikan kondisi gagal juga diuji.

## Menjalankan tes lokal

Dari direktori utama proyek dengan Node.js 22.12 atau lebih baru dan npm, jalankan perintah berikut di salinan pengujian.

```sh
cd backend
npm ci
npm test -- --runInBand tests/unit
```

Tes katalog menjalankan rute Express, repositori, dan penanganan kesalahan dengan simulasi respons basis data. Cakupannya meliputi halaman kosong, pergantian tahun di WIB, kombinasi filter yang bertentangan, serta pencocokan ID insiden tanpa memuat kata pencarian dalam log. Performa indeks PostgreSQL, pengiriman surel nyata, dan kondisi konkurensi memerlukan bukti pengujian terpisah.

## Mencatat keputusan

Dalam ulasan PR baru, sebutkan nomor PR lama yang diperiksa, berkas atau fungsi yang ditinjau, hasil tes, dan temuan yang perlu diperbaiki. Catat ruang lingkup yang belum diperiksa. Gunakan **Request changes** jika ada perbaikan wajib atau **Approve** jika perubahan baru dapat diterima. Persetujuan berlaku untuk PR baru.
