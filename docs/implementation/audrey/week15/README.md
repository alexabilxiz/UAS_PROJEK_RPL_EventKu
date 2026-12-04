# Week 15 — Dokumentasi Backend dan Alur Produksi

## 1. Lingkungan produksi yang terdokumentasi

Dokumentasi tim menyebut deployment Cloudflare Workers dengan Neon PostgreSQL.

- URL aplikasi: https://uas-projek-rpl-eventku.yuhugelo4.workers.dev
- Swagger UI: https://uas-projek-rpl-eventku.yuhugelo4.workers.dev/api-docs/
- Health check: `/health`

Rincian dan bukti visual produksi yang sudah ada:
- [Verifikasi deployment dan batas pengujian](../../../bambang/week15/evidence/verification.md)
- [Katalog produksi desktop](../../../bambang/week15/evidence/produksi-katalog-desktop-1440.png)
- [Katalog produksi mobile](../../../bambang/week15/evidence/produksi-katalog-mobile-360.png)
- [Swagger UI produksi](../../../bambang/week15/evidence/produksi-swagger-live-1440.png)

## 2. Status alur produksi yang diminta

Alur yang harus dibuktikan: penyelenggara mengajukan event → admin menyetujui → event tampil di katalog → mahasiswa RSVP → kuota berubah dari 1 menjadi 0 → mahasiswa membatalkan RSVP → kuota kembali menjadi 1.

**Bukti yang tersedia belum membuktikan seluruh alur tulis tersebut di database produksi.** Catatan verifikasi Week 15 menyebut pemeriksaan produksi yang dilakukan bersifat read-only. Catatan yang sama menyebut simulasi lintas peran pada demo lokal, bukan bukti transaksi tulis pada produksi.

Bukti demo lokal yang tersedia:
- [Katalog demo lokal](../../../bambang/week15/evidence/demo-week15-katalog.png)
- [Detail sebelum RSVP](../../../bambang/week15/evidence/demo-week15-sebelum-rsvp.png)
- [Detail sesudah RSVP](../../../bambang/week15/evidence/demo-week15-sesudah-rsvp.png)
- [Detail sesudah pembatalan](../../../bambang/week15/evidence/demo-week15-sesudah-batal.png)

Bukti tersebut menunjukkan alur demo lokal yang didokumentasikan tim. Jangan memberi label sebagai transaksi produksi.

## 3. Bukti tambahan yang masih diperlukan

Untuk membuktikan skenario produksi berkuota satu kursi, koordinasikan akun uji dan event uji dengan tim, lalu lampirkan bukti yang memperlihatkan:
1. Event berkuota satu diajukan oleh penyelenggara.
2. Admin menyetujui event.
3. Event muncul pada katalog publik.
4. Sebelum RSVP, kuota tersedia satu.
5. Setelah RSVP berhasil, kuota tersedia nol.
6. Setelah pembatalan RSVP berhasil, kuota tersedia satu kembali.

Setiap screenshot perlu memperlihatkan halaman, status, dan waktu pengujian. Jangan menampilkan password, token, atau data pribadi. Jangan menguji transaksi tulis pada produksi tanpa persetujuan tim dan akun/event uji yang disiapkan.

## 4. Finalisasi dokumentasi backend

README backend diperbarui pada level dokumentasi:
- jumlah tes diselaraskan dengan catatan verifikasi terbaru, yaitu 64 tes Jest;
- coverage dicatat sesuai laporan verifikasi;
- endpoint `POST /auth/logout` ditambahkan ke daftar endpoint;
- batas uji `pg-mem` dibedakan dari uji integrasi PostgreSQL 18.1 lokal.

Angka dan hasil tersebut bersumber dari `docs/implementation/bambang/week15/evidence/verification.md`. Ini merupakan hasil verifikasi tim yang dicatat dalam repository, bukan klaim bahwa Audrey sendiri menjalankan seluruh tes.

## 5. Status

Dokumentasi backend dapat dipakai sebagai ringkasan teknis. Bukti alur produksi 1 → 0 → 1 dan hasil UAT pengguna tetap perlu dilengkapi secara terpisah.
