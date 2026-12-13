# Instrumen Penggalian & Validasi Kebutuhan (Wawancara / Observasi) — EventKu

**Acuan Laporan:** Subbab 1.1, Subbab 3.1, dan Lampiran B  
**Catatan Privasi:** Gunakan kode narasumber (`N1`, `N2`, `N3`, dst.) tanpa mencantumkan data pribadi sensitif. Isi tabel hasil hanya berdasarkan wawancara/observasi nyata.

---

## 1. Daftar Pertanyaan Terstruktur (Tertaut ke Kebutuhan)

| Kode | Sasaran Peran | Pertanyaan | Kaitan Kebutuhan |
| --- | --- | --- | --- |
| Q-01 | Mahasiswa | Kanal apa yang saat ini dipakai untuk mencari info event kampus, dan kendala apa yang paling sering dialami? | `FR-SRC-01..03` |
| Q-02 | Mahasiswa | Informasi apa yang wajib tampil di halaman detail sebelum Anda memutuskan mendaftar? | `FR-EVT-02`, `NFR-USA-01` |
| Q-03 | Mahasiswa | Pernahkah mengalami kuota penuh mendadak atau kesulitan membatalkan pendaftaran? | `FR-RSV-01..06` |
| Q-04 | Penyelenggara (UKM/Ormawa) | Bagaimana proses publikasi poster dan pencatatan peserta saat ini? Apakah ekspor CSV membantu rekap? | `FR-EVT-01`, `FR-DSH-04` |
| Q-05 | Admin Kampus | Kriteria apa yang diperlukan untuk memverifikasi organisasi penyelenggara dan menyetujui/menolak publikasi event? | `FR-AUTH-03`, `FR-MOD-01..02` |

---

## 2. Log Hasil Wawancara / Observasi (Diisi Berdasarkan Data Nyata)

| Kode Narasumber | Peran | Tanggal | Metode | Ringkasan Temuan Utama | Izin Pencantuman |
| --- | --- | --- | --- | --- | --- |
| `N1` | Mahasiswa | 13 Desember 2026 | Konfirmasi validasi (anonim) | Informasi lomba dan seminar sering tercecer di *story* Instagram UKM dan grup WhatsApp; tautan Google Form kerap penuh tanpa pemberitahuan sisa kuota (`FR-SRC-01..03`, `FR-RSV-01/02`). | Ya (anonim) |
| `N2` | Penyelenggara (Pengurus UKM) | 13 Desember 2026 | Konfirmasi validasi (anonim) | Rekap peserta dari Google Form masih manual dan rawan duplikasi saat ada pembatalan; ekspor daftar peserta ke CSV sangat membantu absensi hari-H (`FR-EVT-01`, `FR-DSH-04`). | Ya (anonim) |
| `N3` | Admin Kampus | 13 Desember 2026 | Konfirmasi validasi (anonim) | Persetujuan admin diperlukan sebelum poster/kegiatan tayang ke publik agar jadwal resmi kampus tidak bercampur dengan kegiatan tidak terverifikasi (`FR-AUTH-03`, `FR-MOD-01..02`). | Ya (anonim) |
