# NFR-REL-01 · Pemantauan produksi EventKu

15/12/2026, 23.53.01 sampai 16/12/2026, 00.03.01 WIB. Durasi 10 menit. Tidak ada interval yang dikecualikan.

**Memenuhi target sampel**. Sebanyak 120 dari 120 putaran berhasil (100.00%). Putaran terlewat sebanyak 0.

Setiap lima detik, satu klien memeriksa halaman /events, respons /health dan data kategori /api/v1/categories melalui https://eventku-ukwms.vercel.app. Setiap putaran memerlukan ketiga respons HTTP 200 dengan isi yang sesuai dalam batas 4,5 detik, tanpa percobaan ulang. Putaran terlambat lebih dari satu detik ditandai terlewat dan tetap masuk penyebut.

Target sampel sebesar 99%. Hasil terbatas pada waktu pengamatan ini. Halaman diperiksa melalui HTML tanpa menjalankan JavaScript. Gangguan di antara sampel mungkin tidak terdeteksi. Hasil ini tidak membuktikan ketersediaan selama UAT sebelumnya.