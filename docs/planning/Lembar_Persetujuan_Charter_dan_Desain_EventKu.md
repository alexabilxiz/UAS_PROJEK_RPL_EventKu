# Lembar Persetujuan Project Charter, Desain As-Built, dan Penutupan Tindak Lanjut — EventKu

**Mata Kuliah:** INF300 Rekayasa Perangkat Lunak (Semester Gasal 2026/2027)  
**Kelompok:** Kelompok IV — S1 Informatika, Fakultas Teknik UKWMS  
**Ketua Kelompok:** Dustin Pranata Wangsawidjaja (5803024021)  
**Dosen Pengampu:** Peter Rhatodirdjo Angka  

> Dokumen ini adalah lembar persetujuan resmi siap diisi tanggal dan ditandatangani (bukan klaim persetujuan sebelum ditandatangani oleh pihak terkait).

---

## 1. Persetujuan Project Charter (Acuan Subbab 2.4 & Lampiran A)

- **Dokumen acuan:** `docs/planning/EventKu_1_Project_Charter.docx` (v1.0)
- **Ruang lingkup:** Sistem informasi katalog kegiatan kampus, moderasi publikasi, dan pendaftaran berbasis kuota (*Must* pada SRS v2).
- **Status:** `[ ] Disetujui` · `[ ] Disetujui dengan catatan`
- **Tanggal persetujuan:** `______________________`
- **Catatan (jika ada):** `____________________________________________________`

| Peran | Nama / NRP | Tanda Tangan | Tanggal |
| --- | --- | --- | --- |
| Ketua Kelompok IV | Dustin Pranata Wangsawidjaja (5803024021) | | |
| Dosen Pengampu | Peter Rhatodirdjo Angka | | |

---

## 2. Peninjauan & Persetujuan Desain Arsitektur, ERD, dan UI (Acuan Subbab 4.3, 4.5 & Lampiran C)

- **Arsitektur & ERD (17 Tabel):** [Lucidchart As-Built](https://lucid.app/lucidchart/1e49cea3-463-4e91-8273-05b652e5e93a/edit) & `docs/implementation/bambang/week15/DOKUMENTASI_TEKNIS_ARSITEKTUR_FRONTEND.md`
- **Rancangan Antarmuka (UI):** [Figma Layar Tambahan As-Built](https://www.figma.com/design/MFsGfDpgd9SYjqdvOXsIQ3) & `docs/planning/Design Figma EventKu.pdf`
- **Tanggal peninjauan kelompok:** `______________________`

| Peran | Nama / NRP | Persetujuan | Tanda Tangan |
| --- | --- | --- | --- |
| PM & Business Analyst | Dustin Pranata Wangsawidjaja (5803024021) | `[ ] Setuju` | |
| System Architect & Frontend | Bambang Herlambang (5803024019) | `[ ] Setuju` | |
| Backend & UI/UX Developer | Audrey Elizabeth Gracesia (5803024014) | `[ ] Setuju` | |
| QA & DevOps | Alexa Bilxiz Aulia (5803024023) | `[ ] Setuju` | |

---

## 3. Verifikasi Penutupan Rencana Tindak Lanjut Tabel 7.1 (Acuan Subbab 7.2)

| Item Rencana Tindak Lanjut | Status Aktual | Bukti Acuan | PIC | Paraf |
| --- | --- | --- | --- | --- |
| Matriks otorisasi (`TC-24`) | Lulus (43/43 skenario) | `Bukti_Tindak_Lanjut_EventKu/TC-24-matriks-otorisasi.md` | Audrey, Alexa | |
| Responsif & validasi formulir (`TC-25`) | Lulus (18/18 eksekusi) | `frontend-flows.spec.js` (`64e878b`) | Bambang, Alexa | |
| Cakupan unit Auth & Event (`TC-27`) | Lulus (79,19% & 67,90%) | `Bukti_Tindak_Lanjut_EventKu/TC-27-cakupan-pernyataan.json` | Audrey, Alexa | |
| Lintas peramban 8 kombinasi (`TC-28`) | Lulus (8/8 di TestMu AI) | `Bukti_Tindak_Lanjut_EventKu/TC-28-matriks-peramban-testmu.md` | Bambang, Alexa | |
| Optimasi katalog `DEF-02` (`TC-22`) | Sebagian (lokal 6,42 ms; uji ekuivalen arsip terbuka) | `Ringkasan-bukti-uji.md` (`86d733b`) | Audrey, Alexa | |
| Log cadangan produksi 7 hari (`TC-26`) | Sebagian (pulih lokal lulus; log 7 hari produksi terbuka) | `.github/workflows/db-backup.yml` | Alexa, Dustin | |

**Disahkan pada tanggal:** `______________________`  
**Pengesah (Ketua Kelompok IV):** Dustin Pranata Wangsawidjaja (5803024021) — Tanda tangan: `________________`
