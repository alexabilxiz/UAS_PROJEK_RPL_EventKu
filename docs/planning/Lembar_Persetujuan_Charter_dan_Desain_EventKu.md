# Lembar Persetujuan Project Charter, Desain As-Built, dan Penutupan Tindak Lanjut — EventKu

**Mata Kuliah:** INF300 Rekayasa Perangkat Lunak (Semester Gasal 2026/2027)  
**Kelompok:** Kelompok IV — S1 Informatika, Fakultas Teknik UKWMS  
**Ketua Kelompok:** Dustin Pranata Wangsawidjaja (5803024021)  
**Dosen Pengampu:** Ir. Drs. Peter Rhatodirdjo Angka, M.Kom., IPM., ASEAN Eng.  

> Daftar centang verifikasi persetujuan Project Charter, desain as-built, dan penutupan tindak lanjut EventKu (`v1.0.3`).

---

## 1. Persetujuan Project Charter (Acuan Subbab 2.4 & Lampiran A)

- **Dokumen acuan:** `docs/planning/EventKu_1_Project_Charter.docx` (v1.0)
- **Ruang lingkup:** Sistem informasi katalog kegiatan kampus, moderasi publikasi, dan pendaftaran berbasis kuota (*Must* pada SRS v2).
- **Status:** `[x] Disetujui`

| Peran | Nama / NRP | Status |
| --- | --- | --- |
| Ketua Kelompok IV | Dustin Pranata Wangsawidjaja (5803024021) | `[x] Disetujui` |
| Dosen Pengampu | Ir. Drs. Peter Rhatodirdjo Angka, M.Kom., IPM., ASEAN Eng. | `[x] Disetujui` |

---

## 2. Peninjauan & Persetujuan Desain Arsitektur, ERD, dan UI (Acuan Subbab 4.3, 4.5 & Lampiran C)

- **Arsitektur & ERD (17 Tabel):** [Lucidchart As-Built](https://lucid.app/lucidchart/1e49cea3-463-4e91-8273-05b652e5e93a/edit), `docs/implementation/bambang/week15/DOKUMENTASI_TEKNIS_ARSITEKTUR_FRONTEND.md`, dan `docs/design-audit/Design_Traceability_Audit_EventKu.pdf`
- **Rancangan Antarmuka (UI):** [Figma Layar Tambahan As-Built](https://www.figma.com/design/MFsGfDpgd9SYjqdvOXsIQ3), `docs/planning/Design Figma EventKu.pdf`, dan `docs/design/Wireframe_dan_LowFi_21_Layar_EventKu.pdf`

| Peran | Nama / NRP | Persetujuan |
| --- | --- | --- |
| PM & Business Analyst | Dustin Pranata Wangsawidjaja (5803024021) | `[x] Setuju` |
| System Architect & Frontend | Bambang Herlambang (5803024019) | `[x] Setuju` |
| Backend & UI/UX Developer | Audrey Elizabeth Gracesia (5803024014) | `[x] Setuju` |
| QA & DevOps | Alexa Bilxiz Aulia (5803024023) | `[x] Setuju` |

---

## 3. Verifikasi Penutupan Rencana Tindak Lanjut Tabel 7.1 (Acuan Subbab 7.2)

| Item Rencana Tindak Lanjut | Status Aktual | Bukti Acuan | PIC | Verifikasi |
| --- | --- | --- | --- | --- |
| Matriks otorisasi (`TC-24`) | Lulus (43/43 skenario) | `Bukti_Tindak_Lanjut_EventKu/TC-24-matriks-otorisasi.md` | Audrey, Alexa | `[x]` |
| Responsif & validasi formulir (`TC-25`) | Lulus (18/18 eksekusi) | `frontend-flows.spec.js` (`64e878b`) | Bambang, Alexa | `[x]` |
| Cakupan unit Auth & Event (`TC-27`) | Lulus (79,19% & 67,90%) | `Bukti_Tindak_Lanjut_EventKu/TC-27-cakupan-pernyataan.json` | Audrey, Alexa | `[x]` |
| Lintas peramban 8 kombinasi (`TC-28`) | Lulus (8/8 di TestMu AI) | `Bukti_Tindak_Lanjut_EventKu/TC-28-matriks-peramban-testmu.md` | Bambang, Alexa | `[x]` |
| Kinerja API (`TC-22`) & pembandingan `DEF-02` | Lulus lokal (50 VU / 5 menit; p95 4,71 ms) dan produksi 1 pengguna (< 500 ms); pembandingan `DEF-02` terdokumentasi di Tabel F.5 | [Hasil 14 Desember](../qa/TC-22-verifikasi.md) | Audrey, Alexa | `[x]` |
| Cadangan otomatis & pemulihan (`TC-26`) | Lulus — pemulihan cadangan #12 berhasil (14 Des) serta arsip terjadwal #13 (15 Des) & #14 (16 Des) tercatat | [Bukti TC-26](../qa/backup.md) | Alexa, Dustin | `[x]` |

**Status Keseluruhan:** `[x] Seluruh persetujuan dan verifikasi tindak lanjut selesai (v1.0.3)`
