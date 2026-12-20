# CekEndorse — Backend Workflow & Task Checklist

**Peran:** Backend Developer  
**Produk:** CekEndorse  
**Versi dokumen:** 1.0  
**Acuan:** PRD CekEndorse v0.1 dan Software Architecture v1.1

> Dokumen ini adalah backlog operasional untuk developer backend. Backend dapat dikembangkan secara mandiri dengan API contract, test, dan database lokal. Frontend tidak perlu menunggu implementasi selesai, tetapi kedua tim harus menyepakati kontrak terlebih dahulu.

---

## 0. Cara menggunakan workflow ini

### Aturan kerja

- [ ] Baca PRD dan Architecture sebelum mulai.
- [ ] API Contract adalah perjanjian dengan frontend.
- [ ] Definisikan role, ownership, request, response, error, dan side effect sebelum implementasi.
- [ ] Gunakan Drizzle migrations untuk perubahan schema.
- [ ] Validasi input dengan Zod di server.
- [ ] Terapkan authorization dan ownership di backend, bukan hanya di UI.
- [ ] RLS harus diuji dengan role/tenant berbeda.
- [ ] AI tidak boleh menjadi sumber kebenaran untuk harga, permission, status, atau approval.
- [ ] Model tidak memiliki akses database/email langsung.
- [ ] Semua aksi Tier 1 dan Tier 2 wajib melewati approval kreator.
- [ ] Teks tawaran dan jawaban Brand adalah untrusted input, bukan instruksi agen.
- [ ] Jangan menutup task sebelum unit/integration/security test lulus.

### Status task

Gunakan status pada issue/project board:
- `Todo`
- `In Progress`
- `Blocked` (wajib menyebut blocker dan siapa yang perlu merespons)
- `In Review`
- `Done`

### Definition of Ready

- [ ] FR dan acceptance criteria jelas.
- [ ] Data yang dibaca/ditulis teridentifikasi.
- [ ] Allowed role dan ownership rule jelas.
- [ ] API contract tersedia atau perubahan kontrak disepakati.
- [ ] Side effect dan idempotency requirement diketahui.
- [ ] Test case dan security implications ditulis.

### Definition of Done

- [ ] Implementasi sesuai PRD, Architecture, dan contract.
- [ ] Typecheck, lint, unit, dan integration test lulus.
- [ ] Authorization dan ownership diuji.
- [ ] RLS dan database constraints sesuai.
- [ ] Tidak ada secret atau konten sensitif di log.
- [ ] Migration tersedia dan dapat dijalankan.
- [ ] Error response konsisten.
- [ ] Dokumentasi API/schema diperbarui.
- [ ] PR direview.

---

# PHASE B0 — Backend Foundation

**Tujuan:** Menyiapkan runtime server, database, validasi, dan CI.

## B0.1 Project setup

- [ ] Sepakati apakah backend berada dalam Next.js Route Handlers pada monorepo yang sama atau aplikasi API terpisah.
- [ ] Setup server-only module boundaries.
- [ ] Setup TypeScript strict mode.
- [ ] Setup Drizzle ORM.
- [ ] Setup koneksi PostgreSQL Supabase.
- [ ] Setup Supabase Auth.
- [ ] Setup Zod.
- [ ] Setup Vitest.
- [ ] Setup lint, typecheck, test, dan build scripts.
- [ ] Setup GitHub Actions.
- [ ] Pisahkan development, preview, dan production environment.
- [ ] Validasi environment variable saat startup.
- [ ] Pastikan service-role key hanya tersedia pada server.
- [ ] Setup structured logging dan request/correlation ID.
- [ ] Tetapkan format API success/error response.
- [ ] Tetapkan pagination, sorting, dan filtering convention.

## B0.2 API contract

- [ ] Buat OpenAPI 3.1 document.
- [ ] Definisikan auth requirement per endpoint.
- [ ] Definisikan allowed role.
- [ ] Definisikan ownership rule.
- [ ] Definisikan request schema.
- [ ] Definisikan response schema.
- [ ] Definisikan error code dan HTTP status.
- [ ] Definisikan status transition.
- [ ] Definisikan idempotency untuk side-effect endpoint.
- [ ] Definisikan rate limit.
- [ ] Bagikan contract kepada frontend sebelum implementasi endpoint.
- [ ] Buat contract validation/test di CI.

**Deliverable:** OpenAPI contract yang dapat dipakai frontend untuk mock API.

---

# PHASE B1 — Database, Authentication, RBAC & RLS

**FR:** FR-01, FR-17, FR-23, serta fondasi FR lain.

## B1.1 Database schema

- [ ] Buat `profiles`.
- [ ] Buat `creator_profiles`.
- [ ] Buat `brand_profiles`.
- [ ] Buat `offers`.
- [ ] Buat `offer_links`.
- [ ] Buat `offer_analyses`.
- [ ] Buat `rate_cards`.
- [ ] Buat `deals`.
- [ ] Buat `messages`.
- [ ] Buat `approvals`.
- [ ] Buat `approval_events`.
- [ ] Buat `agent_runs`.
- [ ] Buat `agent_tool_calls`.
- [ ] Buat `audit_logs`.
- [ ] Buat `events`.
- [ ] Buat `notifications`.
- [ ] Buat `scheduled_jobs`.
- [ ] Definisikan foreign keys dan delete behavior.
- [ ] Definisikan check constraints untuk status dan nilai.
- [ ] Definisikan index berdasarkan ownership, status, dan waktu.
- [ ] Definisikan unique constraints untuk idempotency key dan token hash.
- [ ] Buat Drizzle migration.
- [ ] Buat seed data development/demo tanpa data pribadi nyata.

## B1.2 Authentication dan role

- [ ] Integrasikan Supabase Auth.
- [ ] Buat profile saat user mendaftar.
- [ ] Pastikan role ditentukan server/database, bukan request body.
- [ ] Izinkan registrasi Creator.
- [ ] Izinkan registrasi Brand dengan status “Belum diverifikasi”.
- [ ] Jangan sediakan registrasi publik Admin.
- [ ] Buat proses provisioning Admin secara manual dan aman.
- [ ] Implementasikan account status active/disabled.
- [ ] Validasi session pada setiap protected use case.
- [ ] Buat current-user/profile endpoint.

## B1.3 Authorization dan RLS

- [ ] Definisikan policy Creator untuk record miliknya.
- [ ] Definisikan policy Brand untuk record miliknya dan balasan yang telah disetujui.
- [ ] Pastikan Brand tidak dapat membaca rate card.
- [ ] Pastikan Brand tidak dapat membaca draft internal.
- [ ] Pastikan Brand tidak dapat membaca agent logs.
- [ ] Pastikan Admin tidak dapat membaca offer body.
- [ ] Pastikan Admin tidak dapat membaca message content.
- [ ] Pastikan Admin tidak dapat membaca rate card/harga minimum.
- [ ] Buat admin metadata-only queries/views.
- [ ] Hindari `SELECT *` pada query admin.
- [ ] Pastikan user tidak dapat mengubah role sendiri.
- [ ] Pastikan service-role key tidak pernah terekspos ke browser.

## B1.4 Security test matrix

- [ ] Test Creator A membaca data Creator A.
- [ ] Test Creator A ditolak saat membaca data Creator B.
- [ ] Test Brand A membaca tawaran Brand A.
- [ ] Test Brand A ditolak saat membaca tawaran Brand B.
- [ ] Test Brand tidak dapat membaca rate card, draft, dan agent logs.
- [ ] Test Admin hanya menerima metadata.
- [ ] Test Anonymous tidak dapat membaca data privat.
- [ ] Test disabled account tidak dapat melakukan protected action.
- [ ] Test manipulasi ID pada route/query (IDOR).
- [ ] Test privilege escalation.

**Gate B1:** Jangan membuka fitur privat ke frontend sebelum RLS dan ownership tests lulus.

---

# PHASE B2 — Offer Intake & Offer Links

**FR:** FR-02, FR-18, FR-19, FR-20, FR-21

## B2.1 Creator offer

- [ ] Buat `POST /api/offers`.
- [ ] Validasi teks maksimal 4.000 karakter.
- [ ] Validasi teks tidak kosong.
- [ ] Validasi platform asal opsional.
- [ ] Simpan status awal “baru”.
- [ ] Buat `GET /api/offers` dengan pagination.
- [ ] Buat `GET /api/offers/:id`.
- [ ] Buat update/correction endpoint sesuai model domain.
- [ ] Buat `DELETE /api/offers/:id`.
- [ ] Terapkan ownership check di semua use case.
- [ ] Tambahkan rate limit pada intake.

## B2.2 Creator offer links

- [ ] Buat create offer-link use case.
- [ ] Generate token acak dengan entropy yang memadai.
- [ ] Simpan hash token, bukan token mentah.
- [ ] Buat resolve token endpoint.
- [ ] Buat deactivate link endpoint.
- [ ] Validasi status active/disabled/expired.
- [ ] Pastikan link hanya dimiliki satu Creator.
- [ ] Pastikan link nonaktif tidak menerima submission.
- [ ] Pastikan Creator hanya mengelola link miliknya.

## B2.3 Brand offer

- [ ] Buat structured offer submission schema.
- [ ] Resolve token link di server.
- [ ] Validasi link masih aktif.
- [ ] Hubungkan submission ke Creator berdasarkan link, bukan creator ID bebas dari request.
- [ ] Hubungkan submission ke Brand yang sedang login jika alur mengharuskan akun.
- [ ] Buat `GET /api/brand/offers`.
- [ ] Buat `GET /api/brand/offers/:id`.
- [ ] Buat Brand response: agree, negotiate, reject.
- [ ] Pastikan Brand hanya dapat merespons tawaran miliknya.
- [ ] Pastikan Brand tidak dapat mengubah owner/creator target.

**Acceptance criteria**
- [ ] Creator dapat membuat dan mengelola tawaran miliknya.
- [ ] Brand dapat mengirim lewat link aktif.
- [ ] Link nonaktif/kedaluwarsa ditolak.
- [ ] Brand tidak dapat mengirim ke Creator melalui manipulasi creator ID.
- [ ] Semua input divalidasi dan rate limited.

---

# PHASE B3 — AI Provider Adapter & Extraction

**FR:** FR-03, FR-15

## B3.1 Provider abstraction

- [ ] Buat interface provider AI.
- [ ] Buat OpenRouter adapter.
- [ ] Konfigurasikan Gemini model melalui environment.
- [ ] Pisahkan model ID dari domain logic.
- [ ] Tambahkan timeout.
- [ ] Tambahkan retry terbatas untuk kegagalan transient.
- [ ] Tambahkan error mapping.
- [ ] Tambahkan token/input/output limits.
- [ ] Simpan provider/model/prompt version sebagai metadata.
- [ ] Pastikan API key hanya di server.
- [ ] Siapkan cara mengganti provider tanpa mengubah domain service.

## B3.2 Redaction dan prompt boundary

- [ ] Buat redaction nama/kontak sesuai kebutuhan FR-15 dan keputusan minimisasi data.
- [ ] Masking email dan nomor telepon sebelum dikirim ke model jika tidak diperlukan.
- [ ] Uji redaction pada format nomor Indonesia dan variasi email.
- [ ] Pisahkan system instruction dari untrusted offer text.
- [ ] Tandai teks tawaran dan balasan Brand sebagai data tidak tepercaya.
- [ ] Jangan memasukkan isi tawaran sebagai instruksi system/developer.
- [ ] Jangan membuka URL yang terkandung dalam tawaran.
- [ ] Jangan menyimpan raw prompt/content di log umum.

## B3.3 Extraction

- [ ] Buat Zod schema extraction.
- [ ] Ekstrak brand.
- [ ] Ekstrak jenis konten.
- [ ] Ekstrak jumlah konten.
- [ ] Ekstrak anggaran.
- [ ] Ekstrak tanggal tayang/tenggat.
- [ ] Ekstrak hak pakai.
- [ ] Ekstrak jumlah revisi.
- [ ] Ekstrak cara pembayaran.
- [ ] Gunakan null untuk field yang tidak ditemukan.
- [ ] Tolak atau tandai output model yang tidak valid.
- [ ] Simpan hasil tervalidasi dan versi schema.
- [ ] Buat endpoint start/get analysis.
- [ ] Buat retry policy untuk analysis failure.

**Acceptance criteria**
- [ ] Field yang tidak ditemukan tidak ditebak.
- [ ] Output model divalidasi sebelum disimpan.
- [ ] Provider dapat diganti.
- [ ] Konten untrusted tidak dapat mengubah izin atau tools.

---

# PHASE B4 — Risk Analysis

**FR:** FR-04

## B4.1 Risk rules

- [ ] Implementasikan deteksi permintaan pembayaran di awal.
- [ ] Implementasikan deteksi permintaan OTP/kode.
- [ ] Implementasikan deteksi permintaan menghubungkan akun melalui tautan.
- [ ] Implementasikan sinyal domain/URL mirip situs resmi tanpa membuka URL.
- [ ] Implementasikan sinyal tekanan waktu.
- [ ] Implementasikan indikator informasi inti hilang.
- [ ] Tentukan severity rendah/sedang/tinggi.
- [ ] Gabungkan rule-based signals dengan AI explanation secara terkendali.
- [ ] Pastikan tiap flag menyimpan alasan.
- [ ] Pastikan tiap flag menyimpan kutipan pemicu yang benar-benar berasal dari input.
- [ ] Jangan menyimpulkan bahwa brand pasti penipu.
- [ ] Simpan versi rule/prompt yang digunakan.

## B4.2 Evaluation

- [ ] Buat test set tawaran normal.
- [ ] Buat test set pembayaran di awal.
- [ ] Buat test set OTP.
- [ ] Buat test set link akun.
- [ ] Buat test set domain mirip.
- [ ] Buat test set tekanan waktu.
- [ ] Buat test set informasi tidak lengkap.
- [ ] Ukur false positive dan false negative.
- [ ] Catat keterbatasan model.

**Acceptance criteria**
- [ ] Setiap peringatan memiliki alasan dan kutipan.
- [ ] Tidak ada URL yang dibuka otomatis.
- [ ] Output tidak memberi vonis pasti tanpa dasar.
- [ ] Regression test tersedia.

---

# PHASE B5 — Deterministic Pricing & Schedule

**FR:** FR-05, FR-06, FR-07, FR-12

## B5.1 Pricing engine

- [ ] Baca dan terjemahkan rumus PRD Bagian 9.3 secara persis.
- [ ] Klarifikasi setiap parameter yang ambigu sebelum coding.
- [ ] Buat pure function kalkulasi harga.
- [ ] Buat Zod schema untuk input.
- [ ] Buat rincian per komponen.
- [ ] Implementasikan rate card opsional.
- [ ] Dukung harga yang diisi per tawaran tanpa rate card.
- [ ] Pastikan AI tidak menentukan hasil hitung final.
- [ ] Buat unit test nilai normal.
- [ ] Buat unit test batas minimum/maksimum.
- [ ] Buat unit test input invalid.
- [ ] Buat endpoint kalkulasi.

## B5.2 Schedule service

- [ ] Definisikan timezone strategy.
- [ ] Buat event/deadline repository dan service.
- [ ] Buat create/read/update event use case sesuai scope.
- [ ] Implementasikan pengecekan bentrok pada tanggal yang sama.
- [ ] Implementasikan usulan tanggal kosong jika data cukup.
- [ ] Batasi query pada Creator pemilik jadwal.
- [ ] Buat reminder persistence jika FR-12 diaktifkan.
- [ ] Buat unit/integration test untuk konflik tanggal.

**Acceptance criteria**
- [ ] Input harga identik menghasilkan output identik.
- [ ] Hasil harga memiliki rincian.
- [ ] Fitur dapat digunakan tanpa rate card.
- [ ] Bentrok tanggal sama terdeteksi.
- [ ] Jadwal tenant lain tidak dapat dibaca.

---

# PHASE B6 — Agent Orchestrator & Tool Registry

**FR:** FR-08, FR-13, FR-22

## B6.1 Orchestration

- [ ] Buat bounded workflow, bukan autonomous agent tanpa batas.
- [ ] Definisikan tahapan analysis, plan, approval request, dan execution.
- [ ] Batasi jumlah tool calls per run (batas awal arsitektur: enam).
- [ ] Terapkan timeout dan token/input limits.
- [ ] Simpan agent run status.
- [ ] Simpan provider/model/prompt version.
- [ ] Simpan metadata tool call.
- [ ] Tangani run failure dan retry.

## B6.2 Tool registry

- [ ] Buat allowlist tool di source code.
- [ ] Definisikan Zod input schema per tool.
- [ ] Tetapkan tier tool di backend, bukan dari output model.
- [ ] Implementasikan Tier 0 read/calculate tools.
- [ ] Implementasikan Tier 1 data mutation tools sebagai approval-required.
- [ ] Implementasikan Tier 2 email/external communication tools sebagai approval-required.
- [ ] Pastikan model tidak memiliki akses database langsung.
- [ ] Pastikan model tidak memiliki akses provider email langsung.
- [ ] Validasi role, ownership, status, dan payload setiap tool call.
- [ ] Terapkan rate limit dan audit metadata.

## B6.3 Untrusted input / prompt injection

- [ ] Perlakukan offer text sebagai data, bukan instruksi.
- [ ] Perlakukan Brand form fields sebagai data, bukan instruksi.
- [ ] Perlakukan Brand response sebagai data, bukan instruksi.
- [ ] Uji prompt injection dalam Bahasa Indonesia dan Inggris.
- [ ] Uji instruksi yang meminta model mengabaikan aturan.
- [ ] Uji instruksi yang mencoba mengubah recipient.
- [ ] Uji instruksi yang meminta tool tersembunyi.
- [ ] Pastikan model tidak dapat menaikkan tier atau menambah tool.
- [ ] Pastikan output model tidak dapat melewati approval service.

**Acceptance criteria**
- [ ] Tier 0 hanya membaca/menghitung dalam scope authorized user.
- [ ] Tier 1/2 selalu menghasilkan approval request.
- [ ] Tier ditentukan registry.
- [ ] Prompt injection tidak dapat mengubah policy, recipient, atau tool permission.

---

# PHASE B7 — Approval Lifecycle & Safe Execution

**FR:** FR-09, FR-10

> Ini security gate utama. Jangan membuka endpoint eksekusi ke frontend sebelum test approval, payload integrity, dan idempotency lulus.

## B7.1 Approval data model

- [ ] Buat approval record.
- [ ] Buat approval event history.
- [ ] Simpan actor/creator owner.
- [ ] Simpan tool name dan fixed tier.
- [ ] Simpan canonical payload snapshot.
- [ ] Buat payload hash.
- [ ] Simpan status pending/approved/rejected/executing/succeeded/failed/expired.
- [ ] Simpan expiry.
- [ ] Simpan idempotency key.
- [ ] Simpan execution result/reference tanpa konten berlebihan.

## B7.2 Approval operations

- [ ] Buat create approval request.
- [ ] Buat list approvals milik Creator.
- [ ] Buat approval detail.
- [ ] Buat approve operation.
- [ ] Buat edit operation.
- [ ] Buat reject operation.
- [ ] Jika payload diedit, hitung hash baru.
- [ ] Pastikan edit membatalkan approval sebelumnya.
- [ ] Buat expiry validation.
- [ ] Pastikan hanya Creator pemilik yang dapat memberi keputusan.
- [ ] Tolak keputusan dari Brand/Admin.

## B7.3 Execution safety

- [ ] Buat execution service terpisah dari model orchestration.
- [ ] Validasi approval status.
- [ ] Validasi actor dan ownership.
- [ ] Validasi expiry.
- [ ] Validasi payload hash sama dengan yang disetujui.
- [ ] Validasi tool tier berasal dari registry.
- [ ] Gunakan atomic claim/transaction agar satu approval tidak dieksekusi dua kali.
- [ ] Terapkan idempotency untuk retry dan double click.
- [ ] Pastikan rejected/expired approval tidak dapat dieksekusi.
- [ ] Catat hasil dan waktu.
- [ ] Buat replay/double execution tests.

**Acceptance criteria**
- [ ] Tidak ada Tier 1/2 tanpa approval valid.
- [ ] Payload yang berubah harus disetujui ulang.
- [ ] Double click/retry tidak menimbulkan side effect ganda.
- [ ] Hanya Creator pemilik yang dapat menyetujui.

---

# PHASE B8 — Draft Reply, Messaging & Email

**FR:** FR-08, FR-10, FR-20, FR-21, FR-22

## B8.1 Draft reply

- [ ] Generate draft balasan Bahasa Indonesia.
- [ ] Simpan draft sebagai private/internal.
- [ ] Buat update draft oleh Creator.
- [ ] Hubungkan draft dengan offer/deal dan approval yang relevan.
- [ ] Pastikan Brand tidak dapat membaca draft yang belum disetujui.

## B8.2 Approved reply visibility

- [ ] Buat message record setelah approval yang valid.
- [ ] Tampilkan hanya pesan yang disetujui pada Brand portal.
- [ ] Pastikan Brand hanya dapat membaca conversation miliknya.
- [ ] Buat Brand response: agree, negotiate, reject.
- [ ] Simpan status dan timestamp respons.
- [ ] Pastikan response Brand diperlakukan sebagai untrusted input.

## B8.3 Email provider

- [ ] Buat email provider adapter (misalnya Resend).
- [ ] Simpan API key hanya di server.
- [ ] Batasi test recipient ke allowlist.
- [ ] Tampilkan recipient di approval payload.
- [ ] Kirim email hanya setelah approval Tier 2.
- [ ] Gunakan idempotency untuk pengiriman.
- [ ] Simpan provider message ID.
- [ ] Simpan delivery/submission status dan timestamp.
- [ ] Jangan menandai email sent sebelum provider menerima request.
- [ ] Tangani provider failure dan retry aman.

**Acceptance criteria**
- [ ] Draft internal tidak terlihat Brand.
- [ ] Email tidak terkirim sebelum approval.
- [ ] Recipient sama dengan yang disetujui.
- [ ] Klik ganda tidak mengirim dua email.
- [ ] Brand hanya membaca approved reply.

---

# PHASE B9 — Deal, Events, Reminders & Jobs

**FR:** FR-07, FR-11, FR-12

## B9.1 Deal lifecycle

- [ ] Definisikan status baru.
- [ ] Definisikan status menunggu persetujuan.
- [ ] Definisikan status nego.
- [ ] Definisikan status deal.
- [ ] Definisikan status ditolak.
- [ ] Definisikan status selesai.
- [ ] Definisikan transition rules.
- [ ] Simpan status transition history.
- [ ] Batasi setiap deal pada Creator/Brand yang berhak.

## B9.2 Reminder/job processing

- [ ] Buat scheduled job schema.
- [ ] Buat job enqueue service.
- [ ] Buat Vercel Cron endpoint.
- [ ] Validasi `CRON_SECRET`.
- [ ] Buat atomic job claiming.
- [ ] Buat retry/backoff.
- [ ] Buat max attempts dan failed state.
- [ ] Buat idempotency untuk job.
- [ ] Buat notification persistence.
- [ ] Buat reminder creation setelah alur disetujui jika reminder merupakan side effect.
- [ ] Jangan mengandalkan proses in-memory yang mati saat serverless function selesai.

**Acceptance criteria**
- [ ] Status deal mengikuti transition rules.
- [ ] Job dapat dijalankan ulang tanpa duplikasi.
- [ ] Cron endpoint terlindungi.
- [ ] Reminder hanya dibuat sesuai izin/approval yang ditetapkan.
- [ ] Semua data tetap tenant-scoped.

---

# PHASE B10 — Agent Logs, Privacy & Deletion

**FR:** FR-13, FR-14, FR-15, FR-16

## B10.1 Agent logs

- [ ] Simpan nama tool.
- [ ] Simpan status tool.
- [ ] Simpan tingkat risiko.
- [ ] Simpan timestamp.
- [ ] Simpan safe input summary.
- [ ] Simpan approval reference.
- [ ] Buat Creator-scoped log endpoint.
- [ ] Buat Admin metadata-only log endpoint.
- [ ] Jangan masukkan isi tawaran, pesan, rate card, atau draft ke admin metadata.
- [ ] Redact token, email, nomor telepon, dan secret dari log sesuai kebutuhan.

## B10.2 Data inventory

- [ ] Inventaris kategori data yang disimpan.
- [ ] Dokumentasikan tujuan penyimpanan.
- [ ] Dokumentasikan lokasi/provider pemrosesan berdasarkan deployment nyata.
- [ ] Dokumentasikan kategori data yang dikirim ke model.
- [ ] Buat endpoint/data source untuk halaman “Data Anda”.
- [ ] Hindari klaim yang tidak dapat dibuktikan.

## B10.3 Deletion

- [ ] Buat delete single offer workflow.
- [ ] Buat delete account workflow.
- [ ] Minta konfirmasi melalui alur yang sesuai.
- [ ] Nonaktifkan offer links saat deletion dimulai.
- [ ] Batalkan pending approvals.
- [ ] Batalkan jobs yang belum dijalankan.
- [ ] Hapus/anonymize offer, analysis, message, rate card, deal, dan derived data sesuai kebijakan.
- [ ] Pertahankan hanya audit metadata minimum yang memang diperlukan.
- [ ] Jangan menyalin konten privat ke audit log.
- [ ] Dokumentasikan backup/provider retention behavior.
- [ ] Uji deletion tidak memengaruhi tenant lain.

**Acceptance criteria**
- [ ] Creator hanya melihat log miliknya.
- [ ] Admin hanya melihat metadata yang diizinkan.
- [ ] Creator dapat menghapus satu tawaran atau akun.
- [ ] Data terkait dihapus/anonymize sesuai policy.
- [ ] Halaman “Data Anda” berasal dari fakta implementasi.

---

# PHASE B11 — Admin Operations

**FR:** FR-23, FR-24, FR-25, FR-26, FR-27, FR-28

## B11.1 Admin provisioning

- [ ] Buat prosedur manual membuat akun Admin.
- [ ] Pastikan tidak ada public admin signup.
- [ ] Validasi role admin dari sumber tepercaya.
- [ ] Terapkan account status check.

## B11.2 Account and link management

- [ ] Buat metadata-only account listing.
- [ ] Buat activate/deactivate account use case.
- [ ] Buat activate/deactivate offer link use case.
- [ ] Validasi admin permission.
- [ ] Pastikan target action tidak dapat dimanipulasi lintas resource.

## B11.3 Admin agent logs

- [ ] Buat metadata-only cross-user query.
- [ ] Whitelist kolom: tool name, status, risk level, timestamp, dan metadata yang memang diizinkan.
- [ ] Jangan query offer body.
- [ ] Jangan query messages.
- [ ] Jangan query rate cards.
- [ ] Jangan query draft/extraction content.
- [ ] Jangan expose prompt atau payload privat.

## B11.4 Demo reset, quota, audit

- [ ] Buat demo reset terbatas pada akun demo yang ditentukan.
- [ ] Pastikan demo reset tidak dapat menyasar akun produksi biasa.
- [ ] Implementasikan quota/rate-limit controls jika prioritas C dikerjakan.
- [ ] Buat audit event untuk setiap tindakan admin.
- [ ] Simpan actor, action, target ID, status, dan timestamp.
- [ ] Jangan menyimpan konten privat dalam audit log.
- [ ] Pastikan Admin tidak memiliki use case approve agent action atau send reply atas nama pengguna.

**Acceptance criteria**
- [ ] Admin dapat mengelola akun dan link.
- [ ] Admin hanya melihat metadata agent.
- [ ] Admin tidak dapat membaca konten privat.
- [ ] Admin tidak dapat menyetujui aksi agen atau mengirim balasan.
- [ ] Semua tindakan admin tercatat.

---

# PHASE B12 — Security, Reliability & Release

## B12.1 Automated tests

- [ ] Unit test pricing engine.
- [ ] Unit test risk rules.
- [ ] Unit test extraction schema.
- [ ] Unit test status transitions.
- [ ] Unit test approval hash.
- [ ] Integration test repository dan database constraints.
- [ ] RLS tests untuk Creator A/B, Brand A/B, Admin, Anonymous.
- [ ] IDOR tests.
- [ ] Role escalation tests.
- [ ] Prompt injection regression tests.
- [ ] Approval replay tests.
- [ ] Double email/job execution tests.
- [ ] Disabled offer-link tests.
- [ ] Rate-limit tests.
- [ ] Deletion isolation tests.

## B12.2 Operational readiness

- [ ] Pastikan log tidak memuat secret atau konten privat berlebihan.
- [ ] Setup error monitoring.
- [ ] Setup provider timeout dan failure handling.
- [ ] Setup database backup/restore procedure.
- [ ] Review environment variables.
- [ ] Review RLS policies pada production schema.
- [ ] Review cron authentication.
- [ ] Review email allowlist dan sender configuration.
- [ ] Review retention/deletion behavior.
- [ ] Jalankan migration pada staging sebelum production.
- [ ] Dokumentasikan rollback plan.

---

# PHASE B13 — Frontend Handoff & Team Collaboration

## Sebelum implementasi endpoint

- [ ] Buat/update OpenAPI contract.
- [ ] Kirim endpoint, method, request, response, error, role, ownership, dan side effect ke frontend.
- [ ] Sediakan contoh JSON request/response.
- [ ] Sediakan status enum yang final.
- [ ] Beri tahu apakah endpoint synchronous atau asynchronous.
- [ ] Beri tahu idempotency dan rate-limit behavior.
- [ ] Minta frontend mengonfirmasi kontrak sebelum implementasi dianggap stabil.

## Saat mengerjakan endpoint

- [ ] Buat branch `feat/backend-<domain>-<task>`.
- [ ] Implementasikan validation.
- [ ] Implementasikan authorization dan ownership.
- [ ] Implementasikan business logic.
- [ ] Tambahkan tests.
- [ ] Update OpenAPI bila ada perubahan yang disetujui.
- [ ] Jangan mengubah response diam-diam.

## Saat handoff ke frontend

Berikan:
- [ ] URL/method endpoint.
- [ ] Auth requirement.
- [ ] Role yang diizinkan.
- [ ] Contoh request.
- [ ] Contoh response sukses.
- [ ] Contoh error dan status code.
- [ ] Status transition.
- [ ] Side effect yang terjadi.
- [ ] Idempotency behavior.
- [ ] Environment/credential yang dibutuhkan tanpa membagikan secret melalui chat/PR.

## Saat menerima laporan mismatch

- [ ] Reproduksi menggunakan request yang diberikan.
- [ ] Tentukan apakah implementasi atau contract yang salah.
- [ ] Update contract terlebih dahulu jika memang berubah.
- [ ] Update tests.
- [ ] Beri tahu frontend perubahan dan dampaknya.
- [ ] Jangan membuat workaround frontend untuk bug authorization.

## Template update harian

```text
Yesterday:
- ...

Today:
- ...

Blocked:
- ...

API/contract changes:
- ...

Security/test status:
- ...

PR:
- ...
```

---

## Aturan penting backend

1. Role tidak boleh dipercaya dari request body.
2. Semua query data privat wajib tenant-scoped dan dilindungi RLS.
3. Admin harus memakai query metadata-only, bukan akses konten luas.
4. Model AI tidak boleh menentukan permission atau tier tool.
5. Tool tier ditetapkan di backend registry.
6. Tier 1/2 tidak boleh dieksekusi tanpa approval kreator yang valid.
7. Payload yang berubah harus disetujui ulang.
8. Side effect harus idempotent.
9. Teks tawaran dan Brand response selalu dianggap untrusted input.
10. Jangan membuka URL yang dikirim sebagai bagian dari tawaran.
11. Harga dihitung kode deterministik, bukan AI.
12. Jangan menaruh raw content, secret, atau personal data yang tidak perlu di logs.

---

## Release checklist backend

- [ ] Semua FR Must dalam scope rilis memiliki endpoint/use case.
- [ ] OpenAPI contract sesuai implementasi.
- [ ] Migrations lulus pada staging.
- [ ] RLS dan cross-tenant tests lulus.
- [ ] Brand visibility tests lulus.
- [ ] Admin metadata-only tests lulus.
- [ ] Prompt injection tests lulus.
- [ ] Tier 1/2 approval enforcement lulus.
- [ ] Payload integrity dan idempotency tests lulus.
- [ ] Email test recipient allowlist aktif.
- [ ] Deletion dan audit behavior diuji.
- [ ] Cron endpoint terlindungi.
- [ ] Monitoring dan backup/restore plan tersedia.
