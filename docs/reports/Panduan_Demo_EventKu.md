# EventKu · Naskah dan panduan demo
Kelompok IV · INF300 · 16 Desember 2026

## Persiapan di laptop presenter

SEBELUM TAMPIL

### Siapkan demo sebelum masuk kelas

Ekstrak ZIP pengumpulan, lalu ekstrak Demo_EventKu.zip. Gunakan Windows, Node.js 22.12 atau lebih baru, serta npm. Jalankan Demo-EventKu.cmd. Instalasi pertama memerlukan internet. Jika memakai salinan GitHub, jalankan berkas yang sama dari direktori utama.

### Periksa alamat dan peran

Buka http://127.0.0.1:5174/events dan pastikan ada 10 kegiatan. Di halaman masuk, pilih tombol peran pada Mode Demo UAS lalu klik Masuk. Gunakan profil browser terpisah untuk tiap peran, atau keluar sebelum berganti akun. Semua data contoh berada di server lokal.

### Atur ulang sebelum tampil

Setelah latihan, hentikan server dengan Ctrl+C lalu jalankan kembali. Muat ulang semua tab. Periksa Workshop Desain Produk masih berisi 7 dari 8 peserta dan ada dua pengajuan di akun admin. Biarkan terminal terbuka selama demo.

### Jika demo macet

Buka Demo_EventKu.mp4 dari penyimpanan lokal. Video tanpa suara ini menampilkan sepuluh tangkapan layar pengujian dalam 60 detik. Bacakan alur slide 8, lalu tampilkan slide 9 sebagai bukti terpisah dari pengujian produksi.

### Usulan pembagian 10 menit

Dustin membuka selama 2 menit. Audrey mendapat 2 menit, Bambang 3 menit dan Alexa 2 menit 30 detik. Dustin menutup dalam 30 detik. Sisakan sesi tanya jawab sesuai waktu yang diberikan dosen.

### Kesepakatan tim

Semua anggota perlu mengetahui letak bukti. Sebelum mulai, periksa proyektor, tutup notifikasi, dan siapkan PDF slide serta laporan di halaman cetak 133, 165 dan 167. Gunakan katalog lokal untuk demonstrasi agar tidak membuat kegiatan fiktif di produksi.

## Masalah dan keputusan teknis

NASKAH  /  00.00–04.00

### 01   Dustin   /   Kebutuhan mahasiswa

Informasi kegiatan kampus tersebar di beberapa kanal. Mahasiswa perlu mengetahui kegiatan yang sudah disetujui dan apakah masih ada tempat. Hari ini kami akan memperlihatkan apa yang terjadi ketika dua pihak melihat kursi terakhir yang sama.

### 02   Dustin   /   Pembagian kerja

Saya mengelola prioritas dan kebutuhan. Audrey mengembangkan layanan dan desain antarmuka. Bambang menangani arsitektur dan frontend. Alexa mengoordinasikan pengujian dan rilis. Jumlah tiket Jira mencatat penugasan. Satu tiket bisa melibatkan beberapa orang.

### 03   Dustin   /   Alasan memilih Scrum

Kami menyesuaikan Scrum agar setiap sprint menghasilkan alur yang dapat diuji. Hak akses harus siap sebelum moderasi. Setelah publikasi dan pendaftaran berjalan, kami punya data untuk kalender dan pengingat. Kami tetap mencatat kontrak API agar antarmuka dan layanan berkembang bersama.

### 04   Dustin   /   Kriteria penerimaan

Kami mengubah kebutuhan menjadi kondisi yang bisa diuji. Acara baru boleh muncul setelah disetujui. Jika mahasiswa membatalkan, satu kursi harus kembali. Audrey akan menjelaskan bagaimana sistem mempertahankan aturan ini.

### 05   Audrey   /   Arsitektur

Peramban meminta data melalui Vercel. Permintaan API diteruskan ke Worker yang menjalankan Express. Worker mengakses PostgreSQL di Neon. Kami memilih layanan modular dalam satu aplikasi agar alur pendaftaran bisa memakai satu transaksi basis data.

### 06   Audrey   /   Kuota dan konkurensi

Pada ERD, perhatikan hubungan acara dengan pendaftaran. Perintah pembaruan hanya menambah jumlah peserta selama masih ada kursi. Dalam uji lokal, delapan permintaan memperebutkan satu tempat. Satu berhasil dan tujuh ditolak.

### 07   Audrey   /   Pola desain

Repository memusatkan kueri. Saat pendaftaran berhasil, Observer mencatat notifikasi dalam transaksi yang sama. Jika penyimpanan gagal, transaksi dibatalkan. Pengiriman surel berjalan terpisah. Bambang akan memperlihatkan hasilnya dari sisi pengguna.

## Demo dan pembuktian hasil

NASKAH  /  04.00–10.00

### 08   Bambang   /   Mahasiswa dan panitia

Saya memakai data simulasi. Buka Workshop Desain Produk, periksa 7 dari 8 tempat terisi, lalu tekan Daftar Event. Muat ulang detail untuk melihat 8 dari 8. Di akun penyelenggara, buka Lihat peserta, tunjukkan nama pendaftar dan unduh CSV. Delapan baris data tidak termasuk baris judul.

### 08   Bambang   /   Pembatalan dan moderasi

Buka Pendaftaran saya, pilih Batalkan dan konfirmasi. Muat ulang daftar panitia agar terlihat tujuh peserta. Di akun admin, periksa rincian Workshop Presentasi Efektif, setujui dan publikasikan. Kembali ke katalog tanpa filter untuk melihat 11 kegiatan, lalu cari Presentasi Efektif.

### 09   Bambang   /   Bukti produksi

Tiga gambar ini berasal dari pengujian produksi terdahulu di layar 360 piksel. Angka 19, 18 dan 19 menunjukkan sisa kursi. Pada demo lokal tadi kita melihat jumlah peserta terdaftar. Alexa akan menjelaskan hasil uji lainnya.

### 10–11   Alexa   /   Kontrak dan pengujian

Kontrak API membantu kami menyamakan respons yang dibutuhkan antarmuka. Tim menguji ulang temuan setelah perbaikan. Sebanyak 28 kasus uji lulus sesuai ruang lingkup masing-masing. Uji TC-12 di katalog lokal menghasilkan satu kecocokan dan tiga hasil kosong sesuai harapan. Cadangan nomor 12 diuji pulih dan nomor 13 dan 14 berjalan otomatis.

### 12–13   Alexa   /   UAT dan kinerja

Lima skenario UAT lulus. Untuk kinerja, kami membedakan uji satu pengguna pada katalog produksi kosong dari beban 50 pengguna virtual di lingkungan terpisah. Nilai p95 berarti sekitar 95 persen permintaan selesai dalam waktu tersebut atau lebih cepat.

### 14–15   Alexa   /   Keandalan dan Git

Selama sepuluh menit, 120 putaran berhasil. Hasil itu terbatas pada jendela pengamatan. GitHub mencatat dua persetujuan dari satu akun sebelum PR #7 digabung. PR #8 juga disetujui sebelum merge. Versi v1.0.2 menunjuk ke commit 38c1081. Bukti ada di halaman 133 dan 165.

### 16   Dustin   /   Penutup

Ketiga peran dapat menyelesaikan alur inti, dari persetujuan hingga pembatalan. Selanjutnya kami akan memantau ketersediaan sepanjang sesi pengguna dan mendokumentasikan ruang lingkup setiap tinjauan kode. Kami siap menjawab pertanyaan.

## Pertanyaan tentang desain

LATIHAN  /  01

### Mengapa tidak memakai Waterfall?

Aturan moderasi dan kuota memerlukan umpan balik saat beberapa peran mulai terhubung. Iterasi memberi kami kesempatan memperbaiki alur sebelum fitur berikutnya memakai data itu. Konsekuensinya, tim perlu meninjau backlog setiap sprint. Lihat Bab II, hlm. 4–5.

### Apa bedanya kebutuhan fungsional dan nonfungsional?

FR-RSV-03 menyatakan apa yang terjadi saat pendaftaran dibatalkan. NFR-REL-01 menetapkan target ketersediaan layanan. Satu diuji lewat perubahan kursi, yang lain melalui catatan pemantauan. Lihat Lampiran B.1 dan F.6.

### Bagaimana kebutuhan menjadi rancangan?

Gunakan moderasi sebagai contoh. Use case menunjukkan siapa yang mengambil keputusan. Diagram aktivitas menunjukkan jalur setuju dan tolak. Diagram urutan menjelaskan komunikasi antarkomponen. UAT-03 memeriksa hasilnya dari sisi pengguna.

### Mengapa memakai Repository?

Kueri disimpan per domain sehingga rute bisa berfokus pada izin dan respons. Misalnya, reserveSeat berada di backend/src/repositories/registrations.js. Logika kuota dapat ditinjau tanpa mencari SQL di seluruh rute.

### Mengapa memakai Observer?

Peristiwa registered memicu pencatatan notifikasi tanpa menempatkan kode pesan di rute. Pengamat berjalan di transaksi yang sama. Keuntungannya adalah konsistensi. Konsekuensinya, kegagalan pengamat membatalkan transaksi. Lihat backend/src/domainEvents.js.

### Bagaimana algoritma mencegah kursi terjual dua kali?

Basis data memeriksa reserved_seats < quota pada saat UPDATE. Hanya transaksi yang berhasil mengubah baris dapat melanjutkan. Ketika kuota penuh, layanan mengembalikan HTTP 409. Tunjukkan hasil uji di slide 6.

### Apa contoh clean code di EventKu?

Validasi input, akses data, pengendalian rute dan penanganan galat dipisahkan. Tes katalog memeriksa respons halaman kosong dan penanganan kesalahan tanpa koneksi basis data nyata. Pemeriksaan lint mencakup 103 berkas dengan aturan yang tercatat di Lampiran F.6.

## Pertanyaan tentang bukti

LATIHAN  /  02

### Mengapa katalog produksi kosong?

Saat pemeriksaan terakhir tidak ada acara publik yang tampil. Tim memakai data simulasi lokal agar kelas dapat melihat alur lengkap tanpa menayangkan acara fiktif. Bukti produksi tersedia secara terpisah di slide 9.

### Apakah 50 pengguna diuji di produksi?

Uji campuran 50 pengguna virtual berlangsung di lingkungan terpisah. Di produksi satu pengguna mengirim 60 permintaan per jalur pada katalog kosong. Rincian dibedakan di slide 13.

### Apakah uptime 99% terbukti selama UAT?

Hanya sampel sepuluh menit yang mencapai 100 persen. Tiap lima detik kami memeriksa halaman acara, kesehatan layanan dan API kategori. Tidak ada log berkelanjutan yang mencakup UAT-03 pada 4 Desember. Lihat Lampiran F.6, hlm. 164.

### Bagaimana membuktikan pencadangan dapat dipakai?

Cadangan nomor 12 berhasil dipulihkan dengan 17 tabel dan 23 relasi. Eksekusi nomor 13 menghasilkan arsip otomatis. Keberhasilan membuat arsip baru tidak membuktikan bahwa arsip tersebut sudah diuji pulih.

### Apakah ada dua reviewer untuk PR #7?

Satu akun, academicbambang, memberi dua persetujuan untuk commit 38cb756. Bambang-code menggabungkannya ke main. Riwayat ini tidak membuktikan persetujuan sebelum penggabungan PR #2, #4 dan #5. Lihat Lampiran F.6, hlm. 165. Bukti persetujuan PR #8 dan rilis v1.0.2 ada di Lampiran E.1, hlm. 133.

### Bagaimana jika dosen meminta bukti per anggota?

Tunjukkan Lampiran H. Pilih satu tiket Jira untuk anggota tersebut, lalu tunjukkan dokumen, perubahan kode atau hasil uji yang berkaitan. Jelaskan peran pribadi dan bantuan anggota lain.

### Apa arti implementasi 100 persen?

Angka tersebut menggunakan 46 story sebagai penyebut. Tim juga melaporkan 28 kasus uji dan lima skenario UAT. Persentase itu tidak berarti setiap target nonfungsional telah teramati dalam semua kondisi. Gunakan Lampiran B.1 untuk membahas keterbatasannya.


## Bukti yang ditunjukkan saat ditanya

VERIFIKASI  /  16 DESEMBER 2026

### Cara membaca nomor halaman

Nomor berikut mengikuti halaman cetak laporan. Tambahkan sembilan untuk nomor halaman pada penampil PDF. Misalnya, halaman cetak 167 berada di halaman PDF 176.

### Apakah ketiga filter berfungsi bersamaan?

Buka Gambar F.32 pada hlm. 167. Jalankan demo dengan data baru, cari Seminar Karier Teknologi, lalu gunakan tanggal yang tampil pada kegiatan itu sebagai awal dan akhir rentang. Pilih Seminar dan masukkan demo-ukwms sebagai ID penyelenggara. Satu kegiatan harus tampil. Ganti kategori dengan Workshop untuk memperlihatkan hasil kosong.

### Berapa tes yang lulus pada versi yang dipakai?

Uji ulang 16 Desember mencatat 161/161 tes backend, 73/73 tes frontend dan 16/16 skenario Chromium. Hasil filter melengkapi TC-12. Jumlah kasus formal tetap 28. Buka hlm. 168 untuk membedakan kelompok tes ini dari hasil RC1 dan RC2.

### Apa yang belum dapat disimpulkan dari pengujian?

Jangan menyamakan 120 putaran yang berhasil dengan uptime sepanjang UAT. Tiga klik diperiksa pada akun yang sudah masuk. Pengamatan mahasiswa baru tanpa bantuan masih diperlukan. Validasi masukan yang diuji juga belum mencakup semua jalur aplikasi.

### Bagaimana memeriksa rilis dan kontribusi?

Buka hlm. 133 untuk persetujuan PR #8 dan tag v1.0.2 pada commit 38c1081. Buka hlm. 165 untuk riwayat PR #7. Hubungkan tugas tiap anggota dengan bukti implementasi pada hlm. 170–208 dan pembelajaran pada hlm. 209. Revisi dokumen sesudah v1.0.2 disimpan terpisah dari tag tersebut.

### Jika tautan memerlukan izin

Gunakan gambar luring pada hlm. 94–130 untuk diagram dan rancangan antarmuka, hlm. 131 untuk Jira, serta hlm. 134–168 untuk bukti pengujian. Jangan membuka data akun pribadi saat presentasi.
