# Week 12: Dokumentasi Perubahan Endpoint untuk Integrasi Frontend

## 1. Tujuan

Week 12 berfokus pada pendokumentasian perubahan endpoint API yang digunakan dalam proses integrasi frontend dan backend EventKu.

Dokumentasi ini bertujuan untuk memastikan frontend menggunakan endpoint yang sesuai dengan implementasi backend terbaru.

## 2. Perubahan dan Penyesuaian Endpoint

Berdasarkan pemeriksaan implementasi backend EventKu, terdapat beberapa penyesuaian yang perlu diperhatikan saat integrasi frontend.

| Bagian | Penyesuaian | Kegunaan |
|---|---|---|
| Authentication | Penambahan `POST /auth/logout` | Mengakhiri sesi pengguna |
| Pengajuan Event | Penyesuaian status menjadi `pending` | Menyesuaikan status awal pengajuan event oleh penyelenggara |
| Upload Poster | Penyesuaian proses pengiriman file poster | Mendukung pengunggahan poster event |
| Export Data | Penyesuaian fitur ekspor CSV | Memungkinkan pengelola mengunduh data dalam format CSV |

Catatan: Perubahan di atas merupakan penyesuaian yang tercatat dalam dokumentasi backend. Tidak semuanya dapat dipastikan sebagai endpoint baru pada Week 12.

## 3. Endpoint yang Digunakan

Endpoint yang digunakan frontend mengikuti implementasi pada source code backend.

Referensi source code:
- Authentication: `backend/src/routes/auth.js`
- Event: `backend/src/routes/events.js`
- Registrasi dan RSVP: `backend/src/routes/registrations.js`

Frontend perlu menyesuaikan HTTP method, URL endpoint, format request, dan respons API berdasarkan implementasi pada masing-masing route.

## 4. Hasil Integrasi

Penyesuaian dokumentasi endpoint membantu proses integrasi frontend dan backend agar menggunakan kontrak API yang konsisten.

Beberapa hal yang perlu diperhatikan:
- Penggunaan endpoint autentikasi sesuai kebutuhan pengguna.
- Penyesuaian status pengajuan event.
- Pengiriman data dan file poster sesuai format backend.
- Penggunaan endpoint RSVP dan ekspor data sesuai fungsi masing-masing.

## 5. Kesimpulan

Pada Week 12, dilakukan pendokumentasian perubahan dan penyesuaian endpoint API yang digunakan dalam integrasi frontend EventKu. Dokumentasi ini menjadi acuan agar komunikasi antara frontend dan backend berjalan sesuai kontrak API yang tersedia.

**Referensi:** Source code backend EventKu dan dokumentasi API pada repository proyek.