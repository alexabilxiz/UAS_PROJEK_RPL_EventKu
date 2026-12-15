# Panduan presentasi EventKu
Kelompok IV · INF300 · 15 Desember 2026

## Sebelum presentasi
1. Ekstrak paket akhir, lalu ekstrak Demo_EventKu.zip ke folder tersendiri. Gunakan Windows dengan Node.js 22.12 atau lebih baru dan npm. Instalasi pertama memerlukan internet. Lakukan sebelum masuk ruang ujian.
2. Jalankan Demo-EventKu.cmd dan biarkan terminal terbuka. Jika browser belum muncul, buka http://127.0.0.1:5174/events. Pastikan ada 10 kegiatan. Gunakan pilihan akun demo di halaman masuk. Data dan layanan disimulasikan secara lokal.
3. Coba alur sekali. Tekan Ctrl+C untuk berhenti, lalu jalankan kembali dan keluar dari akun sebelum tampil. Siapkan PDF presentasi pada slide 6 sebagai cadangan jika demo bermasalah.

## Usulan pembagian waktu
- Dustin, slide 1–2, 1 menit. Jelaskan masalah informasi acara yang tersebar dan kebutuhan mahasiswa, penyelenggara, serta admin.
- Audrey, slide 3–4, 2 menit. Ikuti satu permintaan dari antarmuka hingga PostgreSQL. Jelaskan cara transaksi menjaga kuota saat beberapa mahasiswa berebut kursi terakhir.
- Bambang, slide 5–6, 3 menit. Peragakan alur di bawah. Bedakan demo simulasi dari rekaman layar produksi pada slide 6.
- Alexa, slide 7–11, 3 menit. Bahas kontrak API, hasil uji, UAT, waktu respons dan pemulihan cadangan. Tunjukkan bukti sesuai pertanyaan.
- Dustin, slide 12, 1 menit. Simpulkan hasil dan sebutkan pemantauan jangka panjang yang masih diperlukan.

## Alur demo
1. Masuk sebagai mahasiswa. Cari Workshop Desain Produk. Periksa lokasi dan jadwal, lalu daftar untuk mengambil kursi terakhir. Jumlah peserta berubah dari 7 menjadi 8.
2. Keluar dan masuk sebagai penyelenggara. Buka daftar peserta workshop, tunjukkan pendaftar baru, lalu ekspor CSV berisi delapan peserta.
3. Kembali ke akun mahasiswa dan batalkan pendaftaran. Masuk lagi sebagai penyelenggara, lalu muat ulang daftar. Tunjukkan bahwa kini tersisa tujuh peserta.
4. Masuk sebagai admin. Dari dua pengajuan yang menunggu, tinjau jadwal dan poster Workshop Presentasi Efektif. Setujui kegiatan tersebut. Tampilkan judulnya di katalog publik dan periksa jumlah kegiatan menjadi 11.

## Saat ditanya penguji
- Apakah 50 orang mengakses produksi bersamaan? Uji campuran 50 pengguna virtual dilakukan di lingkungan pengujian terpisah. Di produksi, satu pengguna mengirim 60 permintaan per jalur untuk katalog kosong. Lihat slide 10.
- Bagaimana membuktikan cadangan bisa dipakai? Tim memulihkan cadangan #12 dari proses yang dipicu Windows Task Scheduler. GitHub Actions menjalankan #13 otomatis dan menghasilkan arsip 9.141.484 byte. Arsip #13 belum diuji pulih. Lihat Bukti/backup13.json.
- Apakah ketersediaan 99% sudah terbukti? Pemantauan produksi 10 menit setara durasi presentasi (15–16 Desember pukul 23.53–00.03 WIB) mencatat 120/120 putaran lulus (100,00%, 360/360 permintaan HTTP 200) pada `/events`, `/health`, dan `/api/v1/categories`, melengkapi 26/26 sampel 3 menit sebelumnya. Hasil ini memenuhi target 99% pada sampel demo, namun terpisah dari sesi UAT-03 (4 Desember) yang belum memiliki log pemantauan berkelanjutan. Lihat Bukti/Uptime.
- Apa yang diperiksa sesudah rilis? Tujuh permintaan ke Worker dan Vercel mendapat HTTP 200. Pengujian kegagalan dilakukan secara lokal. Lihat Bukti/produksi.txt dan Bukti/NFR5.
- Di mana bukti fitur opsional? Buka Bukti/Opsional untuk kalender, notifikasi surel, favorit dan ulasan. Gunakan bukti yang tersedia agar tidak mengirim email atau mengubah data produksi saat presentasi.
