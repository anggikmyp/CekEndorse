# CekEndorse — Frontend Design System (`v2.0 Bento`)

Dokumen ini merupakan panduan desain kanonis untuk implementasi antarmuka **CekEndorse** di direktori `frontend/` (**React.js JavaScript / `.jsx`**, **Tailwind CSS v4.3**, **Lucide Icons**). Seluruh token, komponen, pola interaksi, dan batas isolasi role disusun berdasarkan **CekEndorse Design System v2.0 Bento** (74 Color Variables · 9 Text Styles · 5 Elevations · 31 Metric Variables).

---

## 1. Filosofi Visual & Prinsip Inti

- **Light Bento + Dark Obsidian Contrast:** Menggabungkan kanvas kerja **Light Bento (`#F3F5F8`)** dan kartu putih lembut (`#FFFFFF`) dengan aksen **Dark Obsidian (`#141923`)** untuk panel fitur kritis/CTA gelap serta **Atmospheric Sky Hero (`#E6EEF9` → `#CFE2FC`)** untuk area hero & metrik utama.
- **All-Pill Actions & Soft Bento Surfaces:** Seluruh tombol aksi berbentuk **Pill (`999px`)** berikon **Lucide**; seluruh input memakai permukaan **soft-filled (`#F4F6F9`)** dengan sudut `14–16px`; kartu utama memakai radius Bento `24px` dan modal/shell `28px`.
- **Safety-First & Human-in-the-Loop UI:** UI dirancang agar kreator selalu memverifikasi payload sebelum eksekusi eksternal, tidak pernah memicu aksi otomatis tanpa persetujuan, menampilkan kutipan risiko secara utuh, dan tidak pernah membuka URL tawaran secara otomatis.
- **Aksesibilitas & Anti-Color-Only:** Setiap status semantik **wajib** memadukan warna lembut, **circular icon well Lucide**, dan label teks kontras tinggi `#0B1220`.

---

## 2. Foundations

### 2.1 Colors & Semantic Tokens

#### A. Light Bento Surfaces, Borders & Typography Ink

| Token | Nilai | Penggunaan & Kontras |
|---|---|---|
| `color/bg/canvas` | `#F3F5F8` | Kanvas utama workspace Bento |
| `color/bg/surface` | `#FFFFFF` | Kartu Bento, rail pills, dropdown, modal |
| `color/bg/subtle` | `#F4F6F9` | Input soft-filled Bento, preview payload, tombol netral |
| `color/bg/bento-tint` & `hero-glow` | `#E6EEF9` → `#CFE2FC` | Gradien permukaan Sky-Tint Hero & highlight metrik |
| `color/border/default` | `#E2E8F0` | Garis tepi `1px` kartu Bento, input, tabel, tombol putih |
| `color/fg/primary` | `#0B1220` | Teks utama & teks badge (rasio kontras **16:1**) |
| `color/fg/secondary` | `#475569` | Body copy & deskripsi sekunder (rasio kontras **7.5:1**) |
| `color/fg/muted` | `#64748B` | Metadata, helper text, placeholder, header tabel (rasio kontras **4.7:1**) |

#### B. Dark Obsidian Feature Surfaces, Electric Blue Accent & Overlay Scrim

| Token | Nilai | Penggunaan |
|---|---|---|
| `color/bg/obsidian` | `#141923` | Kartu fitur gelap, Dark CTA, tab aktif, rail item aktif, panel keamanan Auth / 403 |
| `color/bg/obsidian-elevated` | `#1E2534` | Inner panel gelap, input di atas permukaan Dark Obsidian, chip di dalam kartu gelap |
| `color/accent/blue-on-dark` | `#5492FF` (varian rail/badge: `#60A5FA`) | Ikon Lucide aktif di rail & aksen biru pada permukaan Dark Obsidian |
| `color/brand/primary` | `#2563EB` | Primary Blue Pill CTA, checkbox aktif, avatar Creator, Fondo footer |
| `color/overlay/scrim` | `#0B122075` | Backdrop overlay full-screen di belakang modal (`rgba(11, 18, 32, 0.46)`) |
| `color/card/primary` | `linear-gradient(180deg, #2563EB 0%, #5492FF 100%)` | Permukaan kartu gradien primer (`#2563EB` atas × `#5492FF` bawah) |

#### C. Semantic Status Triplets (Foreground + Soft Pill + Circular Icon Well)

Setiap status semantik terdiri dari 3 nada terpadu: **Foreground** (ikon & aksen), **Soft Pill** (latar pastel lembut), dan **Circular Icon Well** (lingkaran pastel sedikit lebih pekat di belakang ikon Lucide). Teks label pada badge selalu memakai `#0B1220`.

| Kategori | Foreground Token | Penggunaan Status Domain |
|---|---|---|
| **Success** | `#059669` | `Risiko Rendah`, `Approved`, `Succeeded`, `Deal`, `Selesai`, `Aktif` |
| **Warning** | `#B45309` | `Risiko Sedang`, `Pending`, `Nego`, `Belum diverifikasi`, `Bentrok Jadwal` |
| **Destructive** | `#DC2626` | `Risiko Tinggi`, `Failed`, `Rejected`, `Ditolak`, `Expired` (atau Neutral sesuai konteks), `Hapus Akun` |
| **Info** | `#2563EB` | `Sedang Menganalisis`, `Executing`, `Baru`, `Info Sistem` |
| **Neutral** | `#475569` | `Belum Dianalisis`, `Nonaktif`, `Tidak ditemukan (null)`, `Belum dikirim`, `Expired` (arsip) |

---

### 2.2 Typography Scale

- **Primary UI Font:** `Inter` — **wajib** mengaktifkan `font-variant-numeric: tabular-nums` untuk seluruh nominal Rupiah (`Rp 6.500.000`), penghitung karakter, dan tanggal/waktu `WIB`.
- **Monospace Font:** `Consolas` (fallback: `ui-monospace, SFMono-Regular, Menlo, monospace`) untuk ID approval, nama tool agen, token URL, dan live character counter.

| Token | Ukuran | Weight | Tracking | Font | Contoh Penggunaan |
|---|---|---|---|---|---|
| `type/display-hero` | `52px` | Bold (`700`) | `-0.02em` | Inter | Headline Landing Page (*"Tinjau Tawaran Endorse dengan Aman."*) |
| `type/h1` | `28px` | Bold (`700`) | `-2%` (`-0.02em`) | Inter | Judul halaman workspace (*"Antrean Persetujuan Aksi Agen (Approval Queue)"*) |
| `type/h2` | `20px` | SemiBold (`600`) | `-1.5%` (`-0.015em`) | Inter | Judul section & modal (*"Tinjauan Ekstraksi & Indikasi Tanda Bahaya"*) |
| `type/h3` | `16px` | SemiBold (`600`) | `-1%` (`-0.01em`) | Inter | Judul kartu & item tawaran (*"Kopi Senja Nusantara: 2x Instagram Reels + Hak Pakai 30 Hari"*) |
| `type/body-md` | `15px` | Regular (`400`) | `0` | Inter (`tabular-nums`) | Paragraf utama, rekomendasi harga & ringkasan analisis |
| `type/body-sm` & `label` | `14px` / `13px` | Regular / Medium | `0` | Inter (`tabular-nums`) | Metadata jadwal WIB, helper text, label input, caption keamanan |
| `type/mono-data` | `13px` | Regular (`400`) | `0` | Consolas | Tool log (`tool: offer.analyze_risk`), ID (`APR-2026-091`), path (`/offer/tok_8xK2mN9p`), counter karakter |

---

### 2.3 Spacing Scale (4px Bento Grid)

| Token | Nilai | Penggunaan Umum |
|---|---|---|
| `space/2` | `8px` | Gap ikon-teks, jarak elemen rapat |
| `space/4` | `16px` | Gap grid kecil, padding internal input/badge |
| `space/5` | `20px` | Padding kartu Bento kompak / gap antar kartu Bento |
| `space/6` | `24px` | Padding standar kartu Bento & section spacing |
| `space/8` | `32px` | Jarak antar blok utama halaman / padding modal |
| `space/12` | `48px` | Jarak antar section marketing / hero spacing |

---

### 2.4 Bento Radius Scale (`v2.0`)

| Token | Nilai | Penggunaan |
|---|---|---|
| `radius/md` | `12px` | Squircle brand logo, icon well kotak membulat (empty/error state) |
| `radius/input` | `14px–16px` | Soft-filled inputs, textarea, select, role selector cards, payload preview box |
| `radius/bento-md` | `24px` | Kartu Bento standar (White, Dark Obsidian, Sky-Tint, Left-Wash Risk), data table container |
| `radius/bento-lg` | `28px` | App shell container & layered modal overlays |
| `radius/full` | `999px` | Semua tombol Pill, status badges, segmented pill tabs, inline alert pills, desktop & mobile floating rails |

---

### 2.5 Elevation & Interactive Glows

| Token | CSS `box-shadow` | Penggunaan |
|---|---|---|
| `shadow/sm` | `0 8px 24px rgba(11, 18, 32, 0.04)` | White Bento Cards, Floating Icon Rail, Mobile Bottom Pill, Dropdown |
| `shadow/blue-cta` | `0 8px 20px rgba(37, 99, 235, 0.27)` | Primary Blue Pill CTA (`#2563EB`) untuk glow interaktif |
| `shadow/obsidian` | `0 14px 32px rgba(11, 18, 32, 0.15)` | Dark Obsidian Feature Card & Layered Modals |

---

### 2.6 Referensi CSS Variables / Tailwind CSS v4.3 (`@theme`)

Simpan token berikut di file stylesheet utama frontend (mis. `frontend/src/index.css`):

```css
@import "tailwindcss";

@theme {
  /* Fonts */
  --font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif;
  --font-mono: "Consolas", ui-monospace, SFMono-Regular, Menlo, monospace;

  /* Light Bento Surfaces & Ink */
  --color-bg-canvas: #F3F5F8;
  --color-bg-surface: #FFFFFF;
  --color-bg-subtle: #F4F6F9;
  --color-bg-bento-tint: #E6EEF9;
  --color-bg-hero-glow: #CFE2FC;
  --color-border-default: #E2E8F0;
  --color-fg-primary: #0B1220;
  --color-fg-secondary: #475569;
  --color-fg-muted: #64748B;

  /* Dark Obsidian & Brand Accent */
  --color-bg-obsidian: #141923;
  --color-bg-obsidian-elevated: #1E2534;
  --color-accent-blue-on-dark: #5492FF;
  --color-accent-rail-active: #60A5FA;
  --color-brand-primary: #2563EB;
  --color-overlay-scrim: #0B122075;

  /* Semantic Status Foregrounds */
  --color-status-success: #059669;
  --color-status-warning: #B45309;
  --color-status-destructive: #DC2626;
  --color-status-info: #2563EB;
  --color-status-neutral: #475569;

  /* Radii */
  --radius-md: 12px;
  --radius-input: 16px;
  --radius-bento-md: 24px;
  --radius-bento-lg: 28px;
  --radius-full: 999px;

  /* Shadows */
  --shadow-bento: 0 8px 24px rgba(11, 18, 32, 0.04);
  --shadow-blue-cta: 0 8px 20px rgba(37, 99, 235, 0.27);
  --shadow-obsidian: 0 14px 32px rgba(11, 18, 32, 0.15);
}
```

---

## 3. Component System

### 3.1 All-Pill Button System (`radius: 999px`)

Seluruh tombol menggunakan bentuk pill penuh (`rounded-full`) dan ikon dari `lucide-react` (ukuran `16–18px`, `strokeWidth={2}`).

| Varian | Background | Border | Teks | Shadow / Catatan | Contoh Label |
|---|---|---|---|---|---|
| **Primary Blue CTA** | `#2563EB` | — | `#FFFFFF` | `shadow/blue-cta`, ikon kanan (`ArrowRight`) | `Mulai Analisis →`, `Daftar Gratis →` |
| **Dark Obsidian CTA** | `#141923` | — | `#FFFFFF` | Aksi utama di workspace & modal approval | `+ Tambah Tawaran`, `Setujui & Jalankan Aksi →` |
| **White Secondary** | `#FFFFFF` | `1px #E2E8F0` | `#0B1220` | Aksi sekunder, tombol toast, batal modal | `Ubah Draf`, `Lihat Detail →`, `Muat Ulang Data` |
| **Subtle Neutral** | `#F4F6F9` | — | `#475569` | Aksi dismiss ringan | `Batal` |
| **Destructive** | `#DC2626` | — | `#FFFFFF` | Penolakan & penghapusan permanen | `Tolak Aksi`, `Ya, Hapus Permanen` |
| **Loading State** | `#1E2534` / `#334155` | — | `#FFFFFF` | Ikon spinner Lucide (`Loader2 animate-spin`), `disabled` | `Memverifikasi...` |
| **Disabled State** | `#E2E8F0` | — | `#94A3B8` | `cursor-not-allowed`, non-interaktif | `Setujui Aksi (Disabled)` |

---

### 3.2 Bento Form Controls

#### A. Soft-Filled Inputs (`radius: 14–16px`)
Input memakai pola **stacked inner label** (label kecil di dalam kontainer input bagian atas + nilai teks di bawahnya) dengan helper text di luar bagian bawah kontainer:

- **Default:** Background `#F4F6F9`, border `1px #E2E8F0`, inner label `#64748B`, value `#0B1220`, helper text `#64748B`.
- **Focus:** Background `#FFFFFF`, border `2px #2563EB`, inner label `#2563EB`, value `#0B1220` (`tabular-nums` untuk nominal/angka), helper text `#2563EB`.
- **Error:** Background tint merah lembut (`#FEF2F2`), border `1px #FCA5A5`/`#DC2626`, inner label `#DC2626`, value `#0B1220`, pesan error `#DC2626` dengan instruksi perbaikan spesifik.
- **Dark Obsidian Variant:** Ditempatkan di dalam panel `#141923`, permukaan input `#1E2534` (`color/bg/obsidian-elevated`), label abu terang, value `#FFFFFF`, helper text muted terang (dipakai di panel keamanan Auth & loading lock).

#### B. Textarea Tawaran (Maks. `4.000` Karakter + Live Counter)
- Header bar: label di kiri + live counter berfont `Consolas` di kanan (format Indonesia: `1.240 / 4.000 karakter`).
- Permukaan `#F4F6F9`, radius `14–16px`.
- Wajib menyertakan catatan keamanan di bawah textarea: *"URL dalam teks disimpan sebagai teks biasa (non-auto-open)."*
- **State Error (Melebihi 4.000 karakter):** Label & counter berubah merah (`4.120 / 4.000 karakter`), latar tint merah lembut, tampilkan selisih karakter yang perlu diringkas agar bisa disimpan.

#### C. Select, Role Selector Cards & Approval Checkboxes
- **Select:** Soft-filled `#F4F6F9`, radius `14–16px`, inner label + value + ikon Lucide `ChevronDown` di kanan.
- **Role Selector Cards:** Grid 2 kolom kartu `14–16px`:
  - *Aktif:* Permukaan `#141923` (Dark Obsidian), judul `#FFFFFF`, deskripsi abu terang.
  - *Tidak Aktif:* Permukaan `#F4F6F9`, border `1px #E2E8F0`, judul `#0B1220`, deskripsi `#64748B`.
- **Approval Checkboxes:**
  - *Unchecked:* Kotak membulat border `#CBD5E1`, opsi tambahan (mis. *Ads Whitelisting*).
  - *Checked (Wajib sebelum approve):* Fill `#2563EB` + centang putih, teks semi-bold (*"Saya telah memeriksa preview payload sebelum menyetujui aksi"*).
  - *Disabled (Safety Lock):* Tidak dapat dicentang (*"Kirim otomatis tanpa persetujuan (Dinonaktifkan demi keamanan)"*).

---

### 3.3 Status Badges & Left-Wash Inline Alert Pills

#### A. Status Badges (`20 Badges`)
Anatomi wajib setiap badge: **Soft Pastel Pill (`999px`)** + **Circular Lucide Icon Well** di sisi kiri + teks **`#0B1220`**.

1. **Risk & Identity (Wajib Brand: `Belum diverifikasi`):**
   - `Risiko Rendah` (Success · `Check`)
   - `Risiko Sedang` (Warning · `AlertTriangle`)
   - `Risiko Tinggi` (Destructive · `XCircle`)
   - `Belum diverifikasi` (Warning · `AlertTriangle` — **wajib tampil** pada seluruh konteks identitas Brand)
   - `Belum dikirim` (Neutral · `Info`)
2. **Approval Queue — 7 Status Wajib (`F5.4`):**
   - `Pending` (Warning · `Clock`)
   - `Approved` (Success · `Check`)
   - `Rejected` (Destructive · `XCircle`)
   - `Executing` (Info · `Loader2`)
   - `Succeeded` (Success · `Check`)
   - `Failed` (Destructive · `XCircle`)
   - `Expired` (Neutral · `Clock` / `Ban`)
3. **Deal Status — 6 Status Wajib (`F7.1`):**
   - Mencakup status alur deal seperti `Baru` (Info), `Nego` (Warning · `ArrowLeftRight`), `Deal` / `Selesai` (Success · `Check`), `Ditolak` (Destructive), serta status nonaktif/belum dianalisis (Neutral) sesuai skema backend OpenAPI.

#### B. Left-Wash Inline Alert Pills
- Bentuk pill penuh (`999px`) dengan latar putih dan **gradien tint semantik halus di sisi kiri (left-wash)** + border semantik tipis + circular Lucide icon well + judul tebal `#0B1220` + deskripsi `#475569`.
- Contoh:
  - *Success:* *"Analisis selesai! — Ekstraksi 8 field & pemeriksaan indikasi tanda bahaya siap ditinjau."*
  - *Warning:* *"Perhatian: Risiko Sedang Terdeteksi — Beberapa field inti tidak ditemukan; tinjau kutipan pemicu utuh."*

---

### 3.4 4 Arketipe Bento Card (`radius: 24px`)

| Arketipe | Permukaan & Aksen | Penggunaan |
|---|---|---|
| **1. White Bento Card** | `#FFFFFF` · border `1px #E2E8F0` · `shadow/sm` | Kontainer utama daftar tawaran, kalkulator harga, form intake, ringkasan metrik harian |
| **2. Dark Obsidian Feature Card** | `#141923` · aksen `#60A5FA` / `#5492FF` · pill dalam `#1E2534` · `shadow/obsidian` | Jadwal tayang WIB, ringkasan Approval Gate kritis, panel keamanan Auth, halaman `403 Forbidden` |
| **3. Soft Sky-Tint Hero Bento Card** | `#E6EEF9` → `#CFE2FC` · Metric Orbs/Pills (`#2563EB`, soft amber) | Metrik utama Dashboard, simulasi kalkulator Landing Page, floating CTA card |
| **4. Left-Wash Risk Citation Card** | Putih dengan left-wash merah halus + border merah tipis + icon well merah | Menampilkan **kutipan pemicu utuh** (verbatim), disclaimer wajib *"Alat bantu penilaian, bukan vonis otomatis."*, dan tombol sekunder `Tinjau Indikasi Risiko` |

---

### 3.5 Segmented Pill Tabs & Bento Data Table Pattern

- **Segmented Pill Tabs:**
  - Tab aktif: Pill Dark Obsidian (`#141923`), teks `#FFFFFF` (contoh: `Ekstraksi & Risiko`).
  - Tab tidak aktif: Teks `#475569` tanpa latar penuh atau latar subtle saat hover (contoh: `Kalkulator Harga`, `Rencana & Draf (1)`).
- **Bento Data Table Pattern:**
  - Dibungkus dalam **White Bento Card (`radius: 24px`, `1px #E2E8F0`, `shadow/sm`)**.
  - Header kolom huruf kapital kecil (`12px`, `#64748B`, tracking lebar), mis.: `BRAND / PENGIRIM`, `RINGKASAN AMAN`, `ANGGARAN`, `STATUS & RISIKO`, `TANGGAL WIB`.
  - Nilai mata uang (`Rp 4.500.000`) dan tanggal (`21 Des 2026`) **wajib** `tabular-nums`.
  - Field yang `null` / tidak diekstrak **wajib** ditulis eksplisit `Tidak ditemukan` (muted `#64748B`), tidak boleh dibiarkan kosong ambigu atau ditebak.
  - Ringkasan pesan tidak pernah merender tautan hidup (*URL aman teks biasa*).

---

### 3.6 Layered Modals, Toasts, Dropdown & Feedback States

#### A. Layered Modal Overlays
- Ditumpuk penuh di atas layar aktif dengan backdrop scrim **`#0B122075`** (`inset-0 fixed`).
- Kontainer modal memakai **`radius: 28px` (`radius/bento-lg`)**, `shadow/obsidian`, dan tombol **Pill (`999px`)** rata kanan.
- **Modal Konfirmasi Approval (`F5.3` — Kirim Balasan ke Brand):**
  - Header dengan icon well shield/warning + peringatan aksi eksternal.
  - Kotak preview payload soft-filled (`#F4F6F9`, `radius: 16px`) menampilkan `TARGET & DAMPAK` serta isi pesan persis seperti yang akan dikirim.
  - Wajib menampilkan catatan status kebenaran server: *"Status 'Berhasil dikirim' baru tampil setelah konfirmasi backend. Edit payload otomatis membatalkan approval lama."*
  - Aksi: `Batal` (White Pill) + `Setujui & Jalankan Aksi →` (Dark Obsidian Pill).
- **Modal Konfirmasi Destruktif (Hapus Tawaran / Nonaktifkan Akun):**
  - Permukaan modal memakai **left-wash merah halus** + icon well `Trash2` merah.
  - Penjelasan dampak yang jelas (*"Tindakan ini tidak dapat dibatalkan."*).
  - Aksi: `Batal` (White Pill) + `Ya, Hapus Permanen` (Destructive Red Pill).

#### B. Left-Wash Toast Notifications & Bento Dropdown Menu
- **Toast (4 Varian: Info, Success, Warning, Error):**
  - Kartu membulat (`16–20px`) dengan **left-wash tint semantik halus**, border semantik tipis, circular Lucide icon well di kiri, judul + pesan singkat, dan tombol White Pill di kanan:
    - *Info:* `Penghapusan Diproses (Async)` → CTA `Cek Status`
    - *Success:* `Koreksi Ekstraksi Tersimpan` → CTA `Lihat Detail`
    - *Warning:* `Approval Lama Tidak Berlaku` → CTA `Tinjau Ulang`
    - *Error:* `Analisis Gagal Dijalankan` → CTA `Coba Lagi`
- **Bento Dropdown Menu:**
  - Popover putih (`#FFFFFF`, `1px #E2E8F0`, `radius: 16–20px`, `shadow/sm`), daftar aksi vertikal dengan aksi destruktif berwarna `#DC2626` (contoh: `Buka Detail Tawaran`, `Analisis Ulang Ekstraksi`, `Hapus Tawaran`).

#### C. Bento Feedback States (Wajib di Setiap Halaman Data)
1. **Loading (`BentoSkeletonCard`):** Kartu Bento putih (`24px`) berisi blok shimmer berbentuk pill (`#E2E8F0` / `#F1F5F9`) yang meniru struktur konten.
2. **Empty State:** Konten terpusat di dalam White Bento Card (`24px`), squircle icon well biru lembut (`12px`), judul + panduan singkat, dan Dark Obsidian Pill CTA (mis. `+ Tambah Tawaran Pertama`).
3. **Error Recovery State:** Konten terpusat di dalam **Left-Wash Red Bento Card (`24px`)**, icon well merah lembut, pesan menenangkan (*"Data server Anda tetap aman."*), dan White Outline Pill CTA (`Muat Ulang Data`).

---

## 4. Navigation Shells & Role Isolation (`F0.2` & `F1.2`)

### 4.1 Headers

- **Marketing Airy Topbar (Fondo Style):**
  - Floating bar putih (`#FFFFFF`, `shadow/sm`, rounded pill/card) berisi logo squircle `#2563EB` + `CekEndorse`, tautan tengah (`Alur Kerja`, `Kalkulator Harga`, `Perbandingan`, `Privasi & Data Anda`), serta tombol kanan `Masuk` (White Pill) dan `Daftar Gratis →` (Primary Blue Pill).
- **Workspace Open Bento Header:**
  - Terbuka langsung di atas kanvas `#F3F5F8`: sapaan personal di kiri (`Halo, Nadya!`) + ringkasan harian `WIB` (`3 tawaran menunggu persetujuan di Approval Gate hari ini (WIB)`), serta input pencarian berbentuk pill (`Cari brand, tawaran, atau status...`) + tombol Dark Obsidian (`+ Tambah Tawaran`) di kanan.

### 4.2 Role-Isolated Desktop Floating Icon Rails

Setiap role **wajib** memakai layout shell dan floating vertical pill rail (`radius: 999px`, `#FFFFFF`, `shadow/sm`) yang **terisolasi total** dan konsisten 100% di setiap halaman role tersebut:

#### 1. Workspace Creator Rail — **8 Ikon Konsisten**
- **5 Ikon Primer (Pil Atas):**
  1. **Dashboard** (Aktif: lingkaran `#141923` + ikon Lucide `#60A5FA` / `#5492FF`)
  2. **Daftar Tawaran** (Intake & Risiko)
  3. **Approval Queue** (Manual Gate)
  4. **Jadwal & Pengingat** (WIB)
  5. **Deal Saya** (6 Status `F7.1`)
- **3 Ikon Sekunder (Pil Tengah):**
  6. **Rate Card & Harga Minimum** (Privat)
  7. **Agent Logs** (Safe Creator View)
  8. **Data Anda** (Privasi & Hapus Akun)
- **Footer Rail:** Ikon Logout + Avatar Pill Creator (mis. `NP`, `#2563EB`).
- **Aturan Wajib:** Seluruh **8 ikon + Logout + Avatar** wajib tampil utuh di seluruh layar Creator tanpa pernah dipangkas.

#### 2. Brand Portal Rail — **2 Ikon Terbatas (`F6`)**
- **Badge Wajib:** `Belum diverifikasi` (Warning badge).
- **2 Ikon Primer:**
  1. **Dashboard Brand** (Ringkasan milik sendiri)
  2. **Tawaran Saya** (Status & balasan yang sudah disetujui)
- **Footer Rail:** Ikon Logout + Avatar Brand (mis. `GN`, soft amber tint).
- **Batas Isolasi Mutlak (`F6`):**
  - **0** pencarian kreator
  - **0** rate card & **0** harga minimum
  - **0** agent logs & **0** draf internal kreator
  - **0** kontrol memerintah agen
  - Brand hanya menerima balasan resmi yang lolos Approval Gate.

#### 3. Admin Console Rail — **5 Ikon Provisioned (`F8`)**
- **5 Ikon Provisioned:**
  1. **Akun Creator & Brand**
  2. **Tautan Tawaran** (Disable)
  3. **Agent Logs** (4 Kolom Metadata)
  4. **Demo Reset & Kuota `FR-27`**
  5. **Audit Log Viewer**
- **Footer Rail:** Ikon Logout + Avatar Admin (mis. `AD`, `#141923`).
- **Batas Isolasi Mutlak (`F8`):**
  - **Metadata-only**: dilarang menampilkan isi tawaran, pesan, rate card, harga minimum, prompt, atau draf internal.
  - **0** tombol approve/send atas nama pengguna.

### 4.3 Mobile Floating Bottom Pill Navigation (`375px`)

Navigasi mobile menggunakan horizontal floating pill (`radius: 999px`, `#FFFFFF`, `shadow/sm`) yang melayang di bawah viewport dengan item aktif berupa lingkaran Dark Obsidian (`#141923`) + ikon `#60A5FA`:

| Role | Jumlah Ikon Mobile | Komposisi |
|---|---|---|
| **Creator** | **5 Ikon** | 5 Ikon Primer (Dashboard, Daftar Tawaran, Approval Queue, Jadwal WIB, Deal Saya); 3 menu sekunder diakses melalui menu profil/halaman pengaturan |
| **Brand** | **2 Ikon Terbatas** | Dashboard Brand, Tawaran Saya |
| **Admin** | **5 Ikon Provisioned** | Akun, Tautan Tawaran, Agent Logs, Demo Reset & Kuota, Audit Log |

---

## 5. Checklist Kepatuhan Implementasi Frontend

Sebelum sebuah komponen atau halaman dianggap selesai, pastikan seluruh poin berikut terpenuhi:

- [ ] **Stack & Ikon:** Menggunakan React.js (`.jsx`), Tailwind CSS v4.3, dan `lucide-react` (tanpa set ikon campuran).
- [ ] **Tipografi Angka & Waktu:** Seluruh nominal Rupiah dan tanggal `WIB` memakai `tabular-nums`; seluruh ID/tool log/token memakai `Consolas`.
- [ ] **Kontras & Badge:** Semua status badge memiliki circular Lucide icon well + teks `#0B1220` (tidak hanya mengandalkan warna).
- [ ] **Brand Identity Rule:** Identitas Brand selalu disertai badge `Belum diverifikasi`.
- [ ] **Keamanan Konten:** URL dari pesan tawaran selalu dirender sebagai teks biasa (*non-auto-open*); field kosong dari AI selalu ditulis `Tidak ditemukan`.
- [ ] **Human-in-the-Loop Gate:** Aksi eksternal wajib melewati modal preview payload (`#0B122075` scrim, `radius: 28px`) + checkbox konfirmasi; perubahan payload membatalkan approval lama; status `Berhasil dikirim` hanya tampil setelah konfirmasi backend.
- [ ] **4 State UI:** Setiap halaman data menangani state **Loading** (Skeleton), **Empty**, **Error** (Left-Wash Recovery), dan **Success**.
- [ ] **Isolasi Role:** Creator (8 ikon), Brand (2 ikon, isolasi `F6`), dan Admin (5 ikon, isolasi `F8`) tidak saling membocorkan menu, data, atau kontrol aksi.
