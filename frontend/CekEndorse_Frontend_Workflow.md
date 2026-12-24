# CekEndorse — Frontend Master PRD, Workflow & Progress Tracker

**Peran:** Frontend Developer  
**Produk:** CekEndorse  
**Stack Frontend:** React.js (JavaScript / `.jsx`, tanpa TypeScript) · Tailwind CSS v4.3 · Lucide Icons · Supabase Auth  
**Versi dokumen:** 1.1  
**Terakhir diperbarui:** 2026-12-24  
**Acuan Utama:**
- PRD Produk: [CekEndorse.md](../CekEndorse.md) (`v0.1`)
- Arsitektur Sistem: [ARCHITECTURE.md](../ARCHITECTURE.md) (`v1.1`)
- Kontrak API: [openapi.yaml](../docs/openapi.yaml) (`OpenAPI 3.1`)
- Design System: [DESIGN.md](./DESIGN.md) (`v2.0 Bento`)
- Spec Modul Frontend: [docs/auth.md](./docs/auth.md)

> Dokumen ini berfungsi sebagai **PRD utama dan papan tracking progres pengembangan frontend CekEndorse**. Tandai checklist di setiap phase **dan** perbarui tabel tracker di bawah setiap kali dokumen spesifikasi atau implementasi kode selesai direview. Frontend boleh berkembang memakai mock API tanpa menunggu backend, selama API contract di `docs/openapi.yaml` sudah disepakati.

---

## PRD Utama & Progress Tracker Frontend

### Legenda Status

| Badge | Arti |
|---|---|
| `⬜ Todo` | Belum dimulai |
| `📝 Spec Ready` | Dokumen desain/spesifikasi selesai, implementasi kode belum dimulai |
| `🟡 In Progress` | Sedang dalam pengembangan |
| `🔴 Blocked` | Terhambat (wajib tulis alasan & PIC di kolom Catatan/Blocker) |
| `👀 In Review` | Pull Request terbuka / menunggu review & QA |
| `✅ Done` | Implementasi, test, acceptance criteria, dan review PR lulus |

### Ringkasan Progres Keseluruhan

- **Phase Selesai (Kode):** `0 / 11` (`0%`)
- **Dokumen Spesifikasi Siap:** `2` ([DESIGN.md](./DESIGN.md), [docs/auth.md](./docs/auth.md))
- **Fokus Aktif Berikutnya:** `F0.1` Project Setup (Vite React.js + Tailwind CSS v4.3) → `F0.3` Design System Components → `F1` Auth Login & Register

### Master Tracker per Phase

| Phase | Area / Fitur Utama | FR Acuan | Dokumen Spec | Status Spec | Status Kode | Progres Kode | Catatan / Blocker |
|---|---|---|---|---|---|---|---|
| **F0** | Frontend Foundation (Setup, Routing, Design System, API & Mock) | Foundation | [DESIGN.md](./DESIGN.md) | `🟡 In Progress` | `⬜ Todo` | `0/4` | Design System doc siap; scaffold Vite React belum dibuat |
| **F1** | Authentication & Role Shell (Login, Register, Role Guard) | `FR-01`, `FR-17`, `FR-23` | [docs/auth.md](./docs/auth.md) | `✅ Done` | `⬜ Todo` | `0/2` | Spec Login & Register (Creator 4 field, Brand 3 field) siap |
| **F2** | Creator Offer Intake & Offer List | `FR-02` | `docs/offers.md` *(belum)* | `⬜ Todo` | `⬜ Todo` | `0/3` | Menunggu F0 & F1 |
| **F3** | Extraction Review & Risk Analysis | `FR-03`, `FR-04`, `FR-15` | `docs/analysis.md` *(belum)* | `⬜ Todo` | `⬜ Todo` | `0/3` | Menunggu F2 |
| **F4** | Pricing & Schedule | `FR-05`–`FR-07`, `FR-12` | `docs/pricing-schedule.md` *(belum)* | `⬜ Todo` | `⬜ Todo` | `0/2` | Menunggu F3 |
| **F5** | Agent Plan, Draft Reply & Approval Gate | `FR-08`–`FR-10`, `FR-13` | `docs/approvals.md` *(belum)* | `⬜ Todo` | `⬜ Todo` | `0/4` | Gerbang keselamatan utama (human-in-the-loop) |
| **F6** | Brand Portal & Public Offer Link | `FR-17`–`FR-22` | `docs/brand-portal.md` *(belum)* | `⬜ Todo` | `⬜ Todo` | `0/4` | Isolasi mutlak F6 & label `Belum diverifikasi` |
| **F7** | Deals, Agent Logs, Reminders & Privacy | `FR-11`–`FR-16` | `docs/deals-privacy.md` *(belum)* | `⬜ Todo` | `⬜ Todo` | `0/4` | Termasuk halaman "Data Anda" & hapus akun |
| **F8** | Admin Console (Metadata-Only) | `FR-23`–`FR-28` | `docs/admin.md` *(belum)* | `⬜ Todo` | `⬜ Todo` | `0/3` | Provisioned admin only; isolasi mutlak F8 |
| **F9** | Integration, Test Matrix & Accessibility Polish | End-to-End | — | `⬜ Todo` | `⬜ Todo` | `0/3` | Ganti mock → live API & uji lintas role |
| **F10** | Handoff, Collaboration & Release Readiness | Release Gate | — | `⬜ Todo` | `⬜ Todo` | `0/1` | Release checklist final sebelum deploy |

### Checklist Ringkas Sub-Modul (Sudah Selesai vs Belum)

#### ✅ Sudah Selesai (Dokumen / Fondasi Awal)
- [x] **Design System Specification (`F0.3` Doc):** Token warna, tipografi, radius Bento, elevasi, komponen, dan isolasi rail terdokumentasi di [DESIGN.md](./DESIGN.md).
- [x] **Auth Specification (`F1.1` & `F1.2` Doc):** Alur Login, Register (Creator 4 field + Brand 3 field), integrasi `/api/auth/register/*` + `/api/me`, dan role shell terdokumentasi di [docs/auth.md](./docs/auth.md).

#### ⬜ Belum Selesai (Backlog Implementasi)
- [ ] **F0.1** Project setup (Vite React.js `.jsx`, Tailwind CSS v4.3, ESLint, alias `@/`, env `VITE_*`, CI)
- [ ] **F0.2** Struktur aplikasi & layout shell terisolasi (Marketing, Auth, Creator, Brand, Admin, `/offer/:token`)
- [ ] **F0.3** Implementasi komponen UI Design System (`Button`, `Input`, `Textarea`, `Select`, `Card`, `Badge`, `Table`, `Tabs`, `Modal`, `Toast`, `Skeleton`, `Empty/Error State`)
- [ ] **F0.4** API client (`Authorization: Bearer`), centralized error handling & mock adapter
- [ ] **F1.1** Authentication UI (`/login`, `/register`, `/auth/callback`, validasi, loading, logout)
- [ ] **F1.2** Role-aware experience (`GET /api/me`, redirect per role, akun nonaktif, `403`, label Brand `Belum diverifikasi`)
- [ ] **F2.1** Creator dashboard awal
- [ ] **F2.2** Input tawaran (batas 4.000 karakter, non-auto-open URL)
- [ ] **F2.3** Offer list & detail tawaran
- [ ] **F3.1** Analysis status & trigger flow
- [ ] **F3.2** Extracted data editor (`null` → `Tidak ditemukan`)
- [ ] **F3.3** Risk flags & verbatim quotation cards
- [ ] **F4.1** Pricing calculator & optional rate card
- [ ] **F4.2** Schedule list, conflict detection & WIB timezone
- [ ] **F5.1** Agent plan panel
- [ ] **F5.2** Draft reply editor (`Belum dikirim`)
- [ ] **F5.3** Approval queue & confirmation modal (`#0B122075` scrim)
- [ ] **F5.4** Approval states (7 status wajib)
- [ ] **F6.1** Brand account & isolated dashboard
- [ ] **F6.2** Public offer submission link (`/offer/:token`)
- [ ] **F6.3** Brand offer portal & response actions (setuju/nego/tolak)
- [ ] **F6.4** Untrusted content handling & Brand isolation guardrails
- [ ] **F7.1** Deal management (6 status wajib)
- [ ] **F7.2** Safe Creator agent logs
- [ ] **F7.3** Reminders (bila FR-12 aktif)
- [ ] **F7.4** Privacy / halaman "Data Anda" & delete flow
- [ ] **F8.1** Admin dashboard (akun & tautan tawaran)
- [ ] **F8.2** Admin metadata-only agent logs (4 kolom)
- [ ] **F8.3** Demo reset, kuota FR-27 & audit log viewer
- [ ] **F9.1** Mock-to-live API integration
- [ ] **F9.2** Full E2E test matrix (Creator, Brand, Admin)
- [ ] **F9.3** Accessibility & responsive polish
- [ ] **F10** Handoff & release checklist final

> **Aturan Pembaruan Tracker:** Setiap kali satu sub-modul selesai di-merge ke `main`, centang checklist detail di bawahnya, pindahkan item dari daftar **Belum Selesai** ke **Sudah Selesai**, perbarui kolom `Status Kode` & `Progres Kode` pada tabel Master Tracker, dan ubah tanggal `Terakhir diperbarui`.

---

## 0. Cara menggunakan workflow ini

### Aturan kerja

- [ ] Baca PRD dan Architecture sebelum mulai mengerjakan fitur.
- [ ] Gunakan API contract sebagai sumber kebenaran request, response, error, role, dan status.
- [ ] Jangan menebak bentuk response backend. Jika belum ada, minta kontrak atau usulkan perubahan kontrak.
- [ ] Bangun UI dengan mock API saat backend belum siap.
- [ ] Pisahkan UI, domain logic, dan API client.
- [ ] Jangan menaruh akses database, provider AI, secret, atau business rule keamanan di frontend.
- [ ] Jangan menganggap menyembunyikan tombol sebagai authorization.
- [ ] Setiap fitur harus punya loading, empty, error, success, dan disabled state yang relevan.
- [ ] Jangan menandai task selesai sebelum acceptance criteria dan test-nya lulus.

### Status task

Gunakan status pada issue/project board:
- `Todo`
- `In Progress`
- `Blocked` (wajib menyebut blocker dan siapa yang perlu merespons)
- `In Review`
- `Done`

### Definition of Ready (sebelum task dimulai)

- [ ] User story/FR yang dikerjakan jelas.
- [ ] Desain atau wireframe tersedia, atau keputusan UI disepakati.
- [ ] API contract tersedia atau mock contract disepakati.
- [ ] Role dan batas data yang boleh ditampilkan jelas.
- [ ] Loading, error, empty, dan success state diketahui.
- [ ] Acceptance criteria dapat diuji.

### Definition of Done (sebelum task ditutup)

- [ ] Implementasi sesuai PRD dan API contract.
- [ ] Lint, test, dan build lulus.
- [ ] Responsive pada mobile dan desktop.
- [ ] Keyboard/focus/form labels layak digunakan.
- [ ] Loading/error/empty/success state ditangani.
- [ ] Tidak ada secret atau data privat yang tidak perlu di client.
- [ ] Unit/component/E2E test yang relevan lulus.
- [ ] Tidak ada data mock yang tertinggal pada production path.
- [ ] PR sudah direview dan dokumentasi diperbarui.

---

# PHASE F0 — Frontend Foundation

**Tujuan:** Membuat fondasi UI dan integrasi yang bisa dipakai semua domain.  
**Prioritas:** Wajib sebelum fitur produk.

## F0.1 Project setup

- [ ] Pastikan aplikasi menggunakan React.js (Vite + JavaScript / `.jsx`, tanpa TypeScript) dan React Router.
- [ ] Konfigurasi Tailwind CSS v4.3 dan `lucide-react` sesuai setup resmi.
- [ ] Setup komponen UI React.js berdasarkan [DESIGN.md](./DESIGN.md) (library primitif aksesibel opsional hanya untuk komponen yang memang dibutuhkan).
- [ ] Konfigurasi ESLint dan Prettier (jika dipakai) untuk JavaScript/JSX.
- [ ] Setup alias import (`@/`) di `vite.config.js` dan `jsconfig.json`.
- [ ] Setup environment variable frontend dengan prefix publik `VITE_` hanya untuk nilai yang aman.
- [ ] Pastikan secret server tidak pernah memakai prefix `VITE_`.
- [ ] Setup lint, test, dan build command.
- [ ] Setup GitHub Actions untuk pemeriksaan pull request.

## F0.2 Struktur aplikasi

- [ ] Buat grup rute marketing (`/`).
- [ ] Buat grup rute auth (`/login`, `/register`, `/auth/callback`).
- [ ] Buat grup rute creator (`/creator/*`).
- [ ] Buat grup rute brand (`/brand/*`).
- [ ] Buat grup rute admin (`/admin/*`).
- [ ] Buat halaman public offer-link berdasarkan token (`/offer/:token`).
- [ ] Buat layout shell terpisah untuk Creator, Brand, dan Admin.
- [ ] Buat halaman not-found (`404`), forbidden (`403`), dan error boundary.
- [ ] Buat pola loading UI untuk rute yang membutuhkan data.

Struktur yang disarankan:

```text
frontend/src/
├── routes/
│   └── AppRouter.jsx
├── pages/
│   ├── marketing/
│   ├── auth/
│   ├── creator/
│   ├── brand/
│   ├── admin/
│   └── offer/                      # /offer/:token
├── components/
│   ├── ui/
│   ├── layout/
│   └── feedback/
├── features/
│   ├── auth/
│   ├── offers/
│   ├── analysis/
│   ├── pricing/
│   ├── schedule/
│   ├── agent/
│   ├── approvals/
│   ├── deals/
│   ├── brand/
│   ├── privacy/
│   └── admin/
├── lib/
│   ├── api/
│   ├── schemas/
│   └── utils/
└── constants/
```

## F0.3 Design system

- [ ] Tetapkan warna semantic: background, foreground, muted, border, primary, destructive, warning, success.
- [ ] Tetapkan typography scale.
- [ ] Tetapkan spacing, radius, shadow, dan container width.
- [ ] Buat Button.
- [ ] Buat Input dan Textarea.
- [ ] Buat Select dan Checkbox.
- [ ] Buat Dialog/Alert Dialog.
- [ ] Buat Dropdown Menu.
- [ ] Buat Card.
- [ ] Buat Badge/Status Badge.
- [ ] Buat Table.
- [ ] Buat Tabs.
- [ ] Buat Toast/notification feedback.
- [ ] Buat Skeleton.
- [ ] Buat Empty State.
- [ ] Buat Error State.
- [ ] Buat Confirm Action Dialog.
- [ ] Buat komponen form field dengan label, helper text, dan error message.

## F0.4 API client dan mock system

- [ ] Sepakati base URL dan format error dengan backend.
- [ ] Buat API client terpusat (`fetch` / `axios`) yang selaras dengan kontrak OpenAPI.
- [ ] Buat centralized request/error handling.
- [ ] Buat mekanisme session & header `Authorization: Bearer <access_token>` (Supabase Auth JS).
- [ ] Buat mock adapter yang bisa diaktifkan lewat environment.
- [ ] Simpan mock data per domain, bukan di dalam komponen halaman.
- [ ] Pastikan bentuk mock response sama persis dengan API contract.
- [ ] Tambahkan test bahwa mock dan schema contract cocok.
- [ ] Dokumentasikan cara mengaktifkan dan menonaktifkan mock mode.

**Gate F0:** Frontend dapat menjalankan semua route shell dan satu contoh request memakai mock tanpa backend live.

---

# PHASE F1 — Authentication & Role Shell

**FR:** FR-01, FR-17, FR-23 (bagian UI/provisioned admin)

## F1.1 Authentication UI

- [ ] Buat halaman login.
- [ ] Buat halaman registrasi.
- [ ] Buat validasi input.
- [ ] Buat feedback untuk kredensial salah.
- [ ] Buat loading state saat submit.
- [ ] Buat logout action.
- [ ] Buat auth callback page jika diperlukan.
- [ ] Buat forgot/reset password hanya jika scope auth mengaktifkannya.

## F1.2 Role-aware experience

- [ ] Ambil profile dan role dari session/backend.
- [ ] Arahkan Creator ke Creator workspace.
- [ ] Arahkan Brand ke Brand workspace.
- [ ] Arahkan Admin ke Admin workspace hanya jika akun sudah diprovision.
- [ ] Jangan tampilkan pilihan registrasi Admin.
- [ ] Tampilkan status akun nonaktif dengan pesan yang sesuai.
- [ ] Tampilkan label “Belum diverifikasi” pada identitas Brand.
- [ ] Tangani session expired.
- [ ] Tangani unauthorized/forbidden response.
- [ ] Jangan mengandalkan route guard frontend sebagai pengamanan data.

**Acceptance criteria**
- [ ] Creator, Brand, dan Admin melihat shell sesuai role.
- [ ] UI tidak menyediakan jalur self-registration Admin.
- [ ] Akun nonaktif tidak ditampilkan seolah dapat menggunakan aplikasi.
- [ ] API tetap menjadi otoritas final untuk akses.

---

# PHASE F2 — Creator Offer Intake & Offer List

**FR:** FR-02

## F2.1 Creator dashboard awal

- [ ] Buat dashboard Creator.
- [ ] Buat navigasi utama Creator.
- [ ] Buat ringkasan tawaran terbaru.
- [ ] Buat CTA untuk menambahkan tawaran.
- [ ] Buat skeleton, empty state, dan error state dashboard.

## F2.2 Input tawaran

- [ ] Buat form tempel teks tawaran.
- [ ] Batasi input maksimal 4.000 karakter.
- [ ] Tampilkan penghitung karakter.
- [ ] Tambahkan pilihan platform asal secara opsional.
- [ ] Validasi teks kosong.
- [ ] Tampilkan konfirmasi sebelum submit bila diperlukan.
- [ ] Tampilkan loading dan kegagalan penyimpanan.
- [ ] Setelah berhasil, arahkan ke detail tawaran.
- [ ] Jangan otomatis membuka URL yang ditempel pengguna.

## F2.3 Offer list dan detail

- [ ] Buat daftar tawaran milik Creator.
- [ ] Tampilkan brand jika diketahui, tanggal, status, dan ringkasan aman.
- [ ] Buat filter status bila endpoint mendukung.
- [ ] Buat halaman detail tawaran.
- [ ] Buat delete confirmation.
- [ ] Tangani not found dan forbidden tanpa membocorkan keberadaan data tenant lain.

**Acceptance criteria**
- [ ] Creator dapat membuat dan membuka tawaran miliknya.
- [ ] UI menolak teks lebih dari 4.000 karakter.
- [ ] URL dalam isi tawaran tidak dibuka otomatis.
- [ ] Data milik Creator lain tidak muncul.

---

# PHASE F3 — Extraction Review & Risk Analysis

**FR:** FR-03, FR-04, FR-15 (tampilan hasil redaction bila relevan)

## F3.1 Analysis experience

- [ ] Buat status analisis: belum dianalisis, berjalan, berhasil, gagal.
- [ ] Buat tombol mulai analisis sesuai state.
- [ ] Buat loading/progress state yang tidak menjanjikan durasi pasti.
- [ ] Buat retry state jika analisis gagal.
- [ ] Tampilkan hasil hanya setelah backend mengembalikan hasil tervalidasi.

## F3.2 Extracted data editor

- [ ] Tampilkan brand.
- [ ] Tampilkan jenis konten.
- [ ] Tampilkan jumlah konten.
- [ ] Tampilkan anggaran.
- [ ] Tampilkan tanggal tayang/tenggat.
- [ ] Tampilkan hak pakai.
- [ ] Tampilkan jumlah revisi.
- [ ] Tampilkan cara pembayaran.
- [ ] Tampilkan nilai null sebagai “Tidak ditemukan”.
- [ ] Buat form koreksi field.
- [ ] Tampilkan indikator perubahan belum disimpan.
- [ ] Buat save/cancel state.
- [ ] Jangan mengisi field kosong dengan tebakan.

## F3.3 Risk flags

- [ ] Tampilkan tingkat risiko rendah/sedang/tinggi.
- [ ] Tampilkan alasan setiap risk flag.
- [ ] Tampilkan kutipan teks pemicu.
- [ ] Tampilkan kategori risiko yang dikenali PRD: pembayaran di awal, OTP/kode, menghubungkan akun lewat tautan, domain mirip situs resmi, tekanan waktu, dan informasi inti hilang.
- [ ] Gunakan bahasa “indikasi/tanda bahaya”, bukan vonis bahwa pihak tertentu pasti penipu.
- [ ] Tampilkan informasi bahwa hasil analisis adalah alat bantu penilaian.
- [ ] Pastikan kutipan tidak dipotong sampai mengubah makna.

**Acceptance criteria**
- [ ] Semua field ekstraksi dapat ditinjau dan dikoreksi.
- [ ] Field yang tidak ditemukan jelas ditandai.
- [ ] Setiap peringatan memiliki kutipan pemicu.
- [ ] UI tidak mengklaim kepastian yang tidak diberikan sistem.

---

# PHASE F4 — Pricing & Schedule

**FR:** FR-05, FR-06, FR-07, FR-12 (reminder jika masuk scope)

## F4.1 Pricing

- [ ] Buat halaman/panel pengaturan rate card opsional.
- [ ] Buat input harga per tawaran.
- [ ] Buat form untuk parameter kalkulasi sesuai rumus PRD Bagian 9.3.
- [ ] Tampilkan rincian setiap komponen harga.
- [ ] Tampilkan total rekomendasi.
- [ ] Tampilkan asumsi yang digunakan.
- [ ] Sediakan edit nilai yang diperbolehkan.
- [ ] Tampilkan validasi dan batas input.
- [ ] Jangan menghitung ulang dengan formula buatan frontend jika backend menjadi sumber kebenaran.
- [ ] Pastikan fitur tetap dapat digunakan tanpa rate card tersimpan.

## F4.2 Schedule

- [ ] Buat daftar jadwal/deadline.
- [ ] Buat tampilan kalender sederhana jika disetujui desain.
- [ ] Tampilkan bentrok pada tanggal yang sama.
- [ ] Tampilkan tanggal alternatif yang dikembalikan backend.
- [ ] Tampilkan timezone secara konsisten.
- [ ] Buat form reminder hanya jika FR-12 masuk rilis.

**Acceptance criteria**
- [ ] Harga ditampilkan sesuai response kalkulasi backend.
- [ ] UI memperlihatkan rincian, bukan hanya angka akhir.
- [ ] Bentrok jadwal terlihat jelas.
- [ ] Rate card tidak pernah ditampilkan pada portal Brand.

---

# PHASE F5 — Agent Plan, Draft Reply & Approval

**FR:** FR-08, FR-09, FR-10, FR-13

> Fitur ini adalah gerbang keselamatan produk. Jangan membuat interaksi yang menyamarkan aksi eksternal sebagai sekadar tombol biasa.

## F5.1 Agent plan

- [ ] Buat panel rencana agen.
- [ ] Tampilkan rekomendasi: terima, nego, tanya detail, atau tolak.
- [ ] Tampilkan alasan dan langkah yang direncanakan.
- [ ] Bedakan rekomendasi dengan aksi yang sudah dijalankan.
- [ ] Tampilkan status agent run.

## F5.2 Draft reply

- [ ] Buat tampilan draf Bahasa Indonesia.
- [ ] Buat editor draf.
- [ ] Tampilkan recipient/tujuan balasan jika tersedia.
- [ ] Tampilkan indikator “Belum dikirim”.
- [ ] Pastikan draf belum disetujui tidak terlihat oleh Brand.

## F5.3 Approval queue

- [ ] Buat daftar approval yang menunggu tindakan.
- [ ] Tampilkan jenis aksi, target, dan dampak.
- [ ] Tampilkan payload/preview yang akan dijalankan.
- [ ] Buat detail approval.
- [ ] Buat tombol setujui.
- [ ] Buat tombol ubah/edit.
- [ ] Buat tombol tolak.
- [ ] Tampilkan dialog konfirmasi untuk aksi yang berdampak eksternal.
- [ ] Jika payload berubah, tampilkan bahwa approval lama tidak berlaku dan perlu persetujuan ulang.
- [ ] Disable submit selama request berjalan.
- [ ] Tangani konflik state, approval expired, dan duplicate request.
- [ ] Jangan optimistically menampilkan status “berhasil dikirim” sebelum backend mengonfirmasi.

## F5.4 Approval state

- [ ] Tampilkan pending.
- [ ] Tampilkan approved.
- [ ] Tampilkan rejected.
- [ ] Tampilkan executing.
- [ ] Tampilkan succeeded.
- [ ] Tampilkan failed.
- [ ] Tampilkan expired.
- [ ] Tampilkan waktu dan hasil eksekusi.

**Acceptance criteria**
- [ ] Setiap aksi yang mengubah data/menghubungi pihak luar memiliki preview.
- [ ] Creator dapat approve, edit, atau reject.
- [ ] Edit payload memerlukan approval baru.
- [ ] UI tidak dapat memanggil endpoint eksekusi tanpa alur approval backend.
- [ ] UI menangani klik ganda dan konflik state.

---

# PHASE F6 — Brand Portal

**FR:** FR-17 sampai FR-22

## F6.1 Brand account

- [ ] Buat halaman registrasi Brand.
- [ ] Buat login Brand.
- [ ] Tampilkan label “Belum diverifikasi”.
- [ ] Buat Brand dashboard.
- [ ] Buat navigasi terbatas Brand.

## F6.2 Offer submission link

- [ ] Buat halaman public form berdasarkan token link kreator.
- [ ] Tampilkan identitas/brief kreator hanya sesuai informasi yang memang boleh dipublikasikan.
- [ ] Buat form tawaran terstruktur sesuai field PRD.
- [ ] Validasi field wajib.
- [ ] Tampilkan pesan jika link tidak valid, nonaktif, atau kedaluwarsa.
- [ ] Jangan tampilkan rate card atau harga minimum kreator.
- [ ] Tampilkan konfirmasi setelah submission berhasil.

## F6.3 Brand offer portal

- [ ] Buat daftar tawaran milik Brand.
- [ ] Buat detail tawaran.
- [ ] Tampilkan status tawaran.
- [ ] Tampilkan hanya balasan kreator yang telah disetujui.
- [ ] Buat tombol setuju.
- [ ] Buat tombol nego.
- [ ] Buat tombol tolak.
- [ ] Tampilkan riwayat respons yang memang diizinkan.
- [ ] Tangani status tawaran yang sudah selesai/ditutup.

## F6.4 Untrusted content handling

- [ ] Tampilkan teks tawaran sebagai konten biasa, bukan instruksi sistem.
- [ ] Jangan menyediakan UI yang mengklaim Brand dapat memberi perintah langsung kepada agen.
- [ ] Escape/render teks secara aman untuk mencegah XSS.
- [ ] Jangan menampilkan log agen, draf internal, atau data privat Creator.

**Acceptance criteria**
- [ ] Brand dapat submit lewat link aktif.
- [ ] Brand dapat melihat tawaran sendiri dan statusnya.
- [ ] Brand dapat merespons balasan yang sudah disetujui.
- [ ] Tidak ada pencarian kreator.
- [ ] Tidak ada akses UI ke rate card, harga minimum, agent logs, atau draft internal.
- [ ] Link nonaktif tidak dapat dipakai submit.

---

# PHASE F7 — Deals, Logs, Reminders & Privacy

**FR:** FR-11 sampai FR-16

## F7.1 Deal management

- [ ] Buat daftar deal.
- [ ] Buat detail deal.
- [ ] Tampilkan status baru, menunggu persetujuan, nego, deal, ditolak, selesai.
- [ ] Tampilkan timeline perubahan status.
- [ ] Tampilkan deadline dan jadwal terkait.

## F7.2 Agent logs

- [ ] Buat daftar aktivitas agen milik Creator.
- [ ] Tampilkan nama tool.
- [ ] Tampilkan ringkasan input yang aman.
- [ ] Tampilkan hasil/status.
- [ ] Tampilkan waktu.
- [ ] Tampilkan referensi approval bila relevan.
- [ ] Hindari menampilkan secret, token, atau data pribadi yang tidak diperlukan.

## F7.3 Reminders

- [ ] Buat reminder list jika FR-12 diaktifkan.
- [ ] Buat create/edit/delete reminder sesuai API.
- [ ] Tampilkan waktu dan timezone.
- [ ] Tampilkan status reminder.

## F7.4 Privacy

- [ ] Buat halaman “Data Anda”.
- [ ] Jelaskan kategori data yang disimpan.
- [ ] Jelaskan tujuan pemrosesan.
- [ ] Jelaskan lokasi/provider hanya berdasarkan konfigurasi nyata.
- [ ] Buat delete single offer flow.
- [ ] Buat delete account flow.
- [ ] Buat konfirmasi eksplisit sebelum penghapusan.
- [ ] Tampilkan status proses penghapusan jika asynchronous.
- [ ] Jangan menjanjikan penghapusan backup/provider yang belum dijamin sistem.

**Acceptance criteria**
- [ ] Creator hanya melihat deal, jadwal, dan log miliknya.
- [ ] Status deal sesuai backend.
- [ ] Pengguna dapat mengakses “Data Anda”.
- [ ] Penghapusan memerlukan konfirmasi dan hasilnya ditampilkan secara jujur.

---

# PHASE F8 — Admin Console

**FR:** FR-23 sampai FR-28

## F8.1 Admin dashboard

- [ ] Buat Admin shell untuk akun yang sudah diprovision.
- [ ] Buat daftar akun Creator dan Brand.
- [ ] Tampilkan ID, role, status, dan tanggal pembuatan yang diizinkan.
- [ ] Buat aksi aktif/nonaktif akun.
- [ ] Buat daftar tautan tawaran.
- [ ] Buat aksi aktif/nonaktif tautan.

## F8.2 Metadata-only agent logs

- [ ] Tampilkan nama tool.
- [ ] Tampilkan status tool.
- [ ] Tampilkan tingkat risiko.
- [ ] Tampilkan waktu.
- [ ] Jangan tampilkan isi tawaran.
- [ ] Jangan tampilkan pesan.
- [ ] Jangan tampilkan rate card/harga minimum.
- [ ] Jangan tampilkan prompt, extraction content, atau draft internal.

## F8.3 Demo reset, quota, audit

- [ ] Buat UI reset akun demo sesuai API.
- [ ] Batasi reset pada akun demo yang ditentukan backend.
- [ ] Buat quota/rate-limit UI hanya jika FR-27 masuk scope rilis.
- [ ] Buat audit log viewer.
- [ ] Tampilkan hasil setiap tindakan admin.
- [ ] Jangan menyediakan tombol approve agent action atau send reply atas nama pengguna.

**Acceptance criteria**
- [ ] Admin hanya melihat metadata.
- [ ] Admin dapat mengaktifkan/menonaktifkan akun dan link.
- [ ] Admin tidak dapat menyetujui aksi agen.
- [ ] Setiap aksi admin menghasilkan audit event dari backend.

---

# PHASE F9 — Integration, Testing & Release

## F9.1 Mock-to-live integration

- [ ] Inventaris semua mock endpoint.
- [ ] Cocokkan mock response dengan OpenAPI/Zod contract.
- [ ] Ganti mock per domain setelah backend endpoint tersedia.
- [ ] Jangan mengubah komponen UI untuk mengakomodasi response yang menyimpang tanpa memperbarui contract.
- [ ] Hapus mock-only behavior dari production build.
- [ ] Uji auth/session pada environment integrasi.

## F9.2 Test matrix

- [ ] Creator: register/login.
- [ ] Creator: create offer.
- [ ] Creator: analyze and review extraction.
- [ ] Creator: review risk flags and quotations.
- [ ] Creator: calculate price.
- [ ] Creator: check schedule.
- [ ] Creator: review plan/draft.
- [ ] Creator: approve/edit/reject action.
- [ ] Creator: view deal and logs.
- [ ] Creator: view “Data Anda” and delete data.
- [ ] Brand: register/login.
- [ ] Brand: submit through active link.
- [ ] Brand: cannot submit through disabled link.
- [ ] Brand: view own offer and approved reply only.
- [ ] Brand: agree/negotiate/reject.
- [ ] Admin: view account metadata.
- [ ] Admin: view agent metadata only.
- [ ] Admin: cannot access private content or approve agent actions.
- [ ] Cross-role navigation and forbidden states.
- [ ] Mobile and desktop viewport checks.

## F9.3 Accessibility and polish

- [ ] Semua input memiliki label.
- [ ] Dialog mengelola focus dengan benar.
- [ ] Semua aksi utama dapat diakses via keyboard.
- [ ] Status tidak dibedakan hanya dengan warna.
- [ ] Kontras teks memadai.
- [ ] Error message menjelaskan cara memperbaiki input.
- [ ] Layout diuji di layar kecil.

---

# PHASE F10 — Handoff & Team Collaboration

## Sebelum mulai task

- [ ] Ambil task dari board dan pastikan Definition of Ready terpenuhi.
- [ ] Catat FR dan acceptance criteria.
- [ ] Cek apakah API contract berubah.
- [ ] Jika kontrak belum tersedia, buat usulan contract dan minta persetujuan backend.

## Saat mengerjakan task

- [ ] Buat branch `feat/frontend-<domain>-<task>`.
- [ ] Implementasikan dengan mock contract.
- [ ] Tambahkan test.
- [ ] Update status task.
- [ ] Catat blocker segera, jangan menunggu akhir sprint.

## Saat handoff ke backend

Berikan:
- [ ] Endpoint/method yang dipakai.
- [ ] Request dan response yang diharapkan.
- [ ] Error state yang perlu didukung.
- [ ] Role/ownership assumptions.
- [ ] Contoh mock response.
- [ ] Screenshot atau rekaman interaksi bila membantu.

## Saat menerima endpoint backend

- [ ] Jalankan contract test.
- [ ] Cocokkan response aktual dengan mock.
- [ ] Laporkan mismatch sebagai contract issue.
- [ ] Uji forbidden/unauthorized/error state.
- [ ] Tandai integrasi selesai hanya setelah test lulus.

## Template update harian

```text
Yesterday:
- ...

Today:
- ...

Blocked:
- ...

Contract/API changes:
- ...

PR:
- ...
```

## Aturan penting frontend

1. Frontend tidak menentukan role berdasarkan input bebas dari browser.
2. Frontend tidak menjalankan aksi Tier 1/2 secara langsung.
3. Frontend tidak mengirim email langsung ke provider.
4. Frontend tidak menyimpan API key Gemini/OpenRouter, Supabase service role, atau Resend secret.
5. Frontend tidak menampilkan data hanya karena komponen memiliki ID.
6. Semua aksi sensitif harus meminta backend memvalidasi authorization dan approval.

---

## Release checklist frontend

- [ ] Semua FR Must yang menjadi scope rilis memiliki UI.
- [ ] Mock API tidak aktif pada production.
- [ ] Tidak ada secret di client bundle.
- [ ] Creator, Brand, dan Admin memiliki navigasi terpisah.
- [ ] Brand tidak melihat informasi privat Creator.
- [ ] Admin tidak melihat isi konten privat.
- [ ] Approval UI menampilkan payload yang benar.
- [ ] Semua loading/error/empty state utama diuji.
- [ ] E2E journey utama lulus.
- [ ] Build production lulus.
