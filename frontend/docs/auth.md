# CekEndorse — Panduan Implementasi Frontend Auth (Login, Register & Role Shell)

Dokumen ini adalah spesifikasi teknis dan panduan layout untuk membangun fitur **Authentication & Role-Aware Experience (Phase F1)** pada `frontend/` (**React.js JavaScript / `.jsx`**, **Tailwind CSS v4.3**, **Lucide Icons**, **Supabase Auth JS**).

**Dokumen Acuan:**
- Workflow Frontend: [CekEndorse_Frontend_Workflow.md](../CekEndorse_Frontend_Workflow.md) (`Phase F1: F1.1 & F1.2`)
- Design System: [DESIGN.md](../DESIGN.md) (`CekEndorse Design System v2.0 Bento`)
- Kontrak API: [openapi.yaml](../../docs/openapi.yaml)
- Validasi Backend: [auth.ts](../../backend/lib/validations/auth.ts) & [auth.service.ts](../../backend/server/services/auth.service.ts)

---

## 1. Ruang Lingkup & Aturan Bisnis Wajib (`FR-01`, `FR-17`, `FR-23`)

1. **Pendaftaran Mandiri Terbatas:** Registrasi publik **hanya** menyediakan pilihan peran **`Creator`** dan **`Brand`**. **Dilarang keras** menampilkan opsi registrasi `Admin` di UI maupun mengirim nilai `role`/`accountType: "admin"`.
2. **Identitas Brand Wajib Berlabel `Belum diverifikasi`:** Baik di kartu pemilih peran saat registrasi maupun setelah login di Brand Portal (`brandProfile.verificationStatus === "unverified"`), UI wajib menampilkan status **`Belum diverifikasi`**.
3. **Server sebagai Sumber Kebenaran Role & Status:** Frontend **tidak boleh** menentukan otorisasi hanya dari state lokal atau JWT metadata mentah. Setelah autentikasi Supabase berhasil, frontend wajib memanggil `GET /api/me` untuk memperoleh `role`, `status`, dan profil tervalidasi dari PostgreSQL backend.
4. **Akun Nonaktif Diblokir:** Jika `GET /api/me` mengembalikan `403 FORBIDDEN` (*"Akun Anda sedang dinonaktifkan."*), UI tidak boleh menampilkan workspace seolah aktif; tampilkan layar status akun nonaktif dan tombol keluar (`Logout`).
5. **Route Guard Bukan Keamanan Data:** Guard rute React Router hanya berfungsi untuk UX navigasi. Pengamanan data tetap ditegakkan oleh backend RBAC dan PostgreSQL RLS.

---

## 2. Struktur Rute & Arsitektur Folder Auth

```text
frontend/src/
├── pages/auth/
│   ├── LoginPage.jsx               # Route: /login
│   ├── RegisterPage.jsx            # Route: /register
│   ├── AuthCallbackPage.jsx        # Route: /auth/callback (verifikasi email / redirect Supabase)
│   ├── ForgotPasswordPage.jsx      # Route: /forgot-password (opsional, dikontrol feature flag)
│   ├── AccountInactivePage.jsx     # Route: /account-inactive (ketika status !== "active")
│   └── ForbiddenPage.jsx           # Route: /403 (Dark Obsidian Feature Card)
├── features/auth/
│   ├── components/
│   │   ├── AuthShellLayout.jsx     # Canvas Atmospheric Sky + Topbar mobile + Bento card
│   │   ├── RoleSelectorCards.jsx   # Pemilih peran Creator vs Brand (tanpa Admin)
│   │   ├── CreatorRegisterFields.jsx # Nama Creator, Email, Password, Primary Platform dropdown
│   │   ├── BrandRegisterFields.jsx   # Nama Brand, Email, Password
│   │   ├── AuthIllustration.jsx    # Panel ilustrasi kanan pada Desktop Register
│   │   └── ProtectedRoute.jsx      # Guard berbasis session + allowedRoles dari GET /api/me
│   ├── context/
│   │   └── AuthContext.jsx         # State session, user profile, loading, login, register, logout
│   ├── services/
│   │   ├── authApi.js              # Integrasi Supabase Auth + endpoint backend (/api/auth/*, /api/me)
│   │   └── authMock.js             # Mock adapter (aktif saat VITE_USE_MOCK_API=true)
│   ├── constants/
│   │   └── platforms.js            # Opsi dropdown Primary Platform Creator
│   └── utils/
│       └── authValidation.js       # Validasi client-side selaras Zod backend
└── lib/
    ├── supabase.js                 # Instance createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
    └── apiClient.js                # Wrapper fetch dengan Authorization: Bearer <access_token>
```

---

## 3. Struktur Layout & Panduan Visual (Berdasarkan `auth-guide.pdf` & `DESIGN.md`)

Seluruh halaman auth menggunakan kanvas gradien **Atmospheric Sky** (`#FFFFFF` / `#F3F5F8` di atas menuju `#E6EEF9` → `#CFE2FC` di bawah), kartu utama **White Bento (`radius: 28px`, `#FFFFFF`, `1px #E2E8F0`, `shadow/sm`)**, input **soft-filled (`#F4F6F9`, `radius: 14–16px`)** dengan **stacked inner label**, dan tombol **Primary Blue Pill (`#2563EB`, `radius: 999px`, `shadow/blue-cta`)**.

### 3.1 Halaman Login (`/login`)

#### A. Layout Mobile (`< 1024px`, acuan `375px`)
- **Top Header Bar (di luar kartu):**
  - Kiri: Logo squircle `#2563EB` (`radius: 12px`, ikon shield-check) + wordmark `CekEndorse` (`#0B1220`, Bold).
  - Kanan: Tombol White Outline Pill (`Beranda`, border `1px #E2E8F0`, arahkan ke `/`).
- **White Bento Card (`radius: 28px`, padding `24px`):**
  - Header rata kiri:
    - Judul (`type/h1`, `28px` Bold): `Masuk ke CekEndorse`
    - Subjudul (`#475569`): `Gunakan akun Creator atau Brand Anda untuk membuka ruang kerja terisolasi.`
  - Form vertikal (gap `16px`):
    1. Input `Alamat Email` (soft-filled `#F4F6F9`, `type="email"`, `autoComplete="email"`).
    2. Input `Kata Sandi` (soft-filled `#F4F6F9`, `type="password"` + toggle intip sandi opsional, `autoComplete="current-password"`). Pada baris label atas di kanan tampilkan tautan `Lupa kata sandi?` (`#2563EB`) **hanya jika** feature flag `VITE_ENABLE_PASSWORD_RESET=true`.
  - Tombol CTA full-width Primary Blue Pill: `Masuk ke Ruang Kerja →` (ikon `ArrowRight`).
  - Footer rata tengah: `Belum punya akun?` + tautan `#2563EB` `Daftar Creator / Brand →` (arahkan ke `/register`).

#### B. Layout Desktop (`>= 1024px`, acuan `1440px`)
- **Centered Bento Shell Card:** Satu kartu putih besar terpusat vertikal & horizontal (`max-w-[680px]`, `min-h-[560px]`, `radius: 28px`, `shadow/sm`, padding `48px`) di atas kanvas Atmospheric Sky.
- Header rata tengah:
  - Judul: `Masuk ke CekEndorse`
  - Subjudul: `Gunakan email dan kata sandi akun Creator atau Brand Anda.`
- Kontainer form terpusat (`max-w-[440px] mx-auto`):
  - `Alamat Email`
  - `Kata Sandi` (+ `Lupa kata sandi?` jika aktif)
  - Tombol full-width: `Masuk ke Ruang Kerja →`
  - Footer rata tengah: `Belum punya akun? Daftar sebagai Creator atau Brand →`

---

### 3.2 Halaman Registrasi (`/register`)

#### A. Layout Mobile (`< 1024px`, acuan `375px`)
- **Top Header Bar (di luar kartu):**
  - Kiri: Logo squircle `#2563EB` + `CekEndorse`.
  - Kanan: Tombol White Outline Pill (`Masuk`, teks `#2563EB`, arahkan ke `/login`).
- **White Bento Card (`radius: 28px`, padding `24px`):**
  - Header rata kiri:
    - Judul: `Buat Akun CekEndorse`
    - Subjudul: `Pendaftaran mandiri khusus Creator atau Brand (tanpa opsi Admin).`
  - **Role Selector Cards (tumpuk vertikal / 1 kolom):**
    - Kartu 1: **`Creator (Aktif)`** — *"Tinjau tawaran, cek risiko & Approval Gate"*
    - Kartu 2: **`Brand (Belum diverifikasi)`** — *"Pantau tawaran sendiri & respons balasan resmi"*
  - **Form Dinamis sesuai Role Terpilih** (lihat Bagian 4 di bawah).
  - Tombol CTA full-width Primary Blue Pill: `Daftar & Buat Ruang Kerja →`

#### B. Layout Desktop (`>= 1024px`, acuan `1440px`)
- **Split 2-Column Layout** di atas kanvas Atmospheric Sky:
  - **Kolom Kiri (~56% lebar):** White Bento Shell Card (`radius: 28px`, `shadow/sm`, padding `40–48px`):
    - Header rata tengah:
      - Judul: `Buat Akun CekEndorse`
      - Subjudul: `Hanya tersedia pilihan peran Creator atau Brand (tanpa opsi Admin).`
    - **Role Selector Cards sejajar 2 kolom (`grid-cols-2 gap-3`):**
      - Kiri: `Creator (Aktif)` — *"Tinjau tawaran, cek risiko & approval gate"*
      - Kanan: `Brand (Belum diverifikasi)` — *"Pantau tawaran sendiri & respons balasan resmi"*
    - **Form Dinamis sesuai Role Terpilih** (gap `12–16px`).
    - Tombol CTA full-width: `Daftar & Buat Ruang Kerja →`
    - Tautan bawah opsional: `Sudah punya akun? Masuk →`
  - **Kolom Kanan (~44% lebar):** Panel ilustrasi editorial bergaya flat vector (kreator memegang ponsel dengan palet `#2563EB` & gelembung pesan tawaran kuning hangat) di atas latar Atmospheric Sky (`hidden lg:flex items-center justify-center`).

#### C. Styling Kartu Pemilih Peran (`RoleSelectorCards`)
- **State Aktif (sesuai `auth-guide.pdf`):** Gradien biru primer (`linear-gradient(180deg, #2563EB 0%, #3B82F6 100%)`), teks judul `#FFFFFF`, deskripsi `rgba(255,255,255,0.88)`, `radius: 16px`, `aria-pressed="true"` / `role="radio"`.
- **State Tidak Aktif:** Latar `#F4F6F9`, border `1px #E2E8F0`, judul `#0B1220`, deskripsi `#64748B`, hover border `#CBD5E1`, `radius: 16px`.
- Saat pengguna mengganti role dari `Creator` ↔ `Brand`, **hapus error validasi field sebelumnya** dan reset field spesifik peran (mis. `primaryPlatform` tidak ikut terkirim saat memilih `Brand`).

---

## 4. Spesifikasi Field Form Registrasi & Validasi

Form registrasi **wajib menyesuaikan field berdasarkan role yang dipilih** agar selaras dengan kebutuhan produk dan skema Zod `.strict()` di [backend/lib/validations/auth.ts](../../backend/lib/validations/auth.ts).

### 4.1 Role `Creator` (4 Field)

| Urutan | Field UI | Nama Payload | Tipe Kontrol | Aturan Validasi |
|---|---|---|---|---|
| 1 | **Nama Creator** | `displayName` | Soft-filled Text Input (`placeholder="contoh: Nadya Pratama"`) | Wajib, trim, min `2` karakter, maks `100` karakter |
| 2 | **Email Aktif** | `email` | Soft-filled Email Input (`placeholder="contoh: nadya@pratama.id"`) | Wajib, format email valid, trim, maks `255` karakter |
| 3 | **Kata Sandi (Min. 8 karakter)** | `password` | Soft-filled Password Input + tombol toggle visibilitas | Wajib, min `8` karakter, maks `128` karakter |
| 4 | **Primary Platform** | `primaryPlatform` | **Bento Select Dropdown** (ikon Lucide `ChevronDown`) | Pilihan media sosial utama tempat kreator dikenal (maks `50` karakter; wajib dipilih di UI agar profil kreator lengkap, sesuai field `primaryPlatform` di backend) |

**Opsi Dropdown `Primary Platform` (`features/auth/constants/platforms.js`):**

```js
export const CREATOR_PRIMARY_PLATFORMS = [
  { value: "Instagram", label: "Instagram" },
  { value: "TikTok", label: "TikTok" },
  { value: "YouTube", label: "YouTube" },
  { value: "X (Twitter)", label: "X (Twitter)" },
  { value: "Threads", label: "Threads" },
  { value: "Facebook", label: "Facebook" },
  { value: "LinkedIn", label: "LinkedIn" },
  { value: "Lainnya", label: "Platform Lainnya" },
];
```

> **Catatan Backend Strict Schema:** Payload Creator **tidak boleh** menyertakan `brandName`, `role`, `status`, atau properti tambahan lain karena `registerCreatorSchema` memakai `.strict()`.

### 4.2 Role `Brand` (3 Field Saja)

| Urutan | Field UI | Nama Payload | Tipe Kontrol | Aturan Validasi |
|---|---|---|---|---|
| 1 | **Nama Brand** | `brandName` | Soft-filled Text Input (`placeholder="contoh: Kopi Senja Nusantara"`) | Wajib, trim, min `2` karakter, maks `120` karakter |
| 2 | **Email Aktif** | `email` | Soft-filled Email Input (`placeholder="contoh: partnership@kopisenja.id"`) | Wajib, format email valid, trim, maks `255` karakter |
| 3 | **Kata Sandi (Min. 8 karakter)** | `password` | Soft-filled Password Input + tombol toggle visibilitas | Wajib, min `8` karakter, maks `128` karakter |

> **Catatan Backend Strict Schema:** Form Brand **hanya** memiliki 3 field di atas — **tanpa** `primaryPlatform` dan **tanpa** `displayName` (`registerBrandSchema` menolak field tambahan). Server otomatis menyimpan `verificationStatus: "unverified"`.

---

## 5. Kontrak API & Alur Integrasi Autentikasi

Base URL backend lokal default: `http://localhost:3001` (konfigurasi via `VITE_API_BASE_URL`).

### 5.1 Alur Registrasi (Penting: Lewat Backend API, Bukan `supabase.auth.signUp`)

Pendaftaran **harus** memanggil endpoint backend agar pembuatan user Supabase + baris PostgreSQL `profiles` & `creator_profiles`/`brand_profiles` berjalan atomik dengan role yang ditetapkan server.

**Opsi Endpoint (Direkomendasikan endpoint terpisah per role):**

1. **Creator:** `POST /api/auth/register/creator`
   ```json
   {
     "displayName": "Nadya Pratama",
     "email": "nadya@pratama.id",
     "password": "PasswordKuat123",
     "primaryPlatform": "Instagram"
   }
   ```
2. **Brand:** `POST /api/auth/register/brand`
   ```json
   {
     "brandName": "Kopi Senja Nusantara",
     "email": "partnership@kopisenja.id",
     "password": "PasswordKuat123"
   }
   ```

*(Alternatif gabungan `POST /api/auth/register` juga tersedia dengan tambahan field `accountType: "creator" | "brand"`, namun tetap menolak `admin`.)*

**Response Sukses (`201 Created`):**
```json
{
  "ok": true,
  "data": {
    "id": "uuid-user",
    "displayName": "Nadya Pratama",
    "role": "creator",
    "status": "active",
    "creatorProfile": {
      "bio": null,
      "primaryPlatform": "Instagram",
      "maxRevisionsDefault": null,
      "usageRightsPolicy": null
    },
    "brandProfile": null
  },
  "meta": {
    "requestId": "req_..."
  }
}
```

**Langkah Pasca-Registrasi `201 Created`:**
1. Langsung coba autentikasi sesi via `supabase.auth.signInWithPassword({ email, password })`.
2. **Jika berhasil (mode `development` saat `email_confirm: true`):** ambil `session.access_token` → panggil `GET /api/me` → arahkan ke workspace sesuai `data.role`.
3. **Jika Supabase mengembalikan error `Email not confirmed` (mode `staging`/`production`):** tampilkan state sukses registrasi dengan instruksi *"Akun berhasil dibuat. Periksa kotak masuk email Anda untuk konfirmasi sebelum masuk."* serta tombol ke `/login`.

---

### 5.2 Alur Login

Login dilakukan menggunakan **Supabase Auth JS** di frontend, lalu diverifikasi profil & role-nya ke backend:

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React Frontend
    participant SB as Supabase Auth
    participant BE as Backend API (/api/me)

    U->>FE: Submit email & password
    FE->>SB: supabase.auth.signInWithPassword({ email, password })
    alt Kredensial Salah
        SB-->>FE: Error (Invalid login credentials)
        FE-->>U: Alert: "Email atau kata sandi salah."
    else Berhasil
        SB-->>FE: Session + access_token
        FE->>BE: GET /api/me (Authorization: Bearer <access_token>)
        alt 200 OK (status: active)
            BE-->>FE: { ok: true, data: { id, role, status, ... } }
            FE-->>U: Redirect sesuai role (creator/brand/admin)
        else 403 FORBIDDEN (Akun Nonaktif)
            BE-->>FE: { ok: false, error: { code: "FORBIDDEN", message: "Akun Anda sedang dinonaktifkan." } }
            FE-->>U: Tampilkan halaman Account Inactive + tombol Logout
        else 401 UNAUTHORIZED
            BE-->>FE: { ok: false, error: { code: "UNAUTHORIZED" } }
            FE->>SB: signOut()
            FE-->>U: Tampilkan pesan sesi tidak valid
        end
    end
```

### 5.3 Endpoint Profil Aktif (`GET /api/me`)

- **Header Wajib:** `Authorization: Bearer <access_token>`
- **Response `200 OK`:**
  ```json
  {
    "ok": true,
    "data": {
      "id": "uuid-user",
      "displayName": "Kopi Senja Nusantara",
      "role": "brand",
      "status": "active",
      "isDemo": false,
      "createdAt": "2026-12-24T10:00:00.000Z",
      "creatorProfile": null,
      "brandProfile": {
        "brandName": "Kopi Senja Nusantara",
        "contactEmail": "partnership@kopisenja.id",
        "verificationStatus": "unverified"
      }
    },
    "meta": {
      "requestId": "req_..."
    }
  }
  ```

### 5.4 Pemetaan Redirect Berdasarkan Role

| Nilai `data.role` | Tujuan Redirect Default | Shell Navigasi |
|---|---|---|
| `creator` | `/creator/dashboard` | Creator Workspace Shell (Desktop Rail 8 ikon / Mobile 5 ikon) |
| `brand` | `/brand/dashboard` | Brand Portal Shell (Desktop & Mobile 2 ikon + badge `Belum diverifikasi`) |
| `admin` | `/admin/accounts` | Admin Console Shell (Desktop & Mobile 5 ikon, provisioned only) |

### 5.5 Alur Logout & Penanganan Session Expired

- **Logout Action:**
  1. Panggil `await supabase.auth.signOut()`.
  2. Bersihkan state `user`, `profile`, dan cache query di memory (mis. React Query / Context).
  3. Redirect ke `/login` dengan `replace: true`.
- **Session Expired:**
  - Dengarkan `supabase.auth.onAuthStateChange`. Jika event `SIGNED_OUT` atau interceptor `apiClient` menerima `401 UNAUTHORIZED`:
    - Panggil cleanup state auth.
    - Tampilkan toast Warning (*"Sesi Anda telah berakhir. Silakan masuk kembali."*) dan arahkan ke `/login?reason=session_expired`.
- **Auth Callback (`/auth/callback`):**
  - Menangani redirect setelah konfirmasi email (atau reset password jika diaktifkan).
  - Membaca session Supabase (`supabase.auth.getSession()` / `exchangeCodeForSession`), memanggil `GET /api/me`, lalu redirect ke workspace sesuai role atau tampilkan error recovery state jika tautan kedaluwarsa.

---

## 6. Penanganan Error & State UI

Seluruh form auth wajib memiliki 4 state eksplisit: **Default**, **Loading**, **Error**, dan **Success**.

| Skenario Error | Sumber / Kode | Perilaku UI |
|---|---|---|
| Validasi input lokal / server | `400 VALIDATION_ERROR` (`details.fieldErrors`) | Tampilkan border merah & pesan error tepat di bawah masing-masing field (mis. `Format email belum valid`, `Kata sandi minimal 8 karakter`) |
| Email sudah terdaftar | `409 CONFLICT` | Tampilkan error pada field Email (*"Email sudah terdaftar. Silakan masuk atau gunakan email lain."*) |
| Kredensial login salah | Supabase Auth error | Tampilkan Left-Wash Red Inline Alert di atas form: *"Email atau kata sandi tidak sesuai. Periksa kembali data Anda."* (jangan sebutkan apakah email ada di sistem) |
| Rate limit tercapai | `429 RATE_LIMITED` | Tampilkan Left-Wash Warning Alert: *"Terlalu banyak percobaan. Tunggu beberapa menit sebelum mencoba lagi."* |
| Akun dinonaktifkan | `403 FORBIDDEN` pada `/api/me` | Tampilkan layar khusus **Akun Nonaktif** (Dark Obsidian Feature Card / Bento Alert) beserta pesan dari server dan tombol `Keluar` |
| Akses role tidak sesuai | `403 FORBIDDEN` pada route/API lain | Tampilkan halaman `403 Forbidden` (Dark Obsidian Feature Card) dengan tombol kembali ke dashboard milik role sendiri |
| Backend / jaringan gangguan | `503 SERVICE_UNAVAILABLE` / Network Error | Tampilkan Left-Wash Error Recovery + tombol `Coba Lagi` |
| Submit sedang diproses | Loading state | Nonaktifkan seluruh input & tombol, ubah tombol CTA menjadi loading state berikon `Loader2 animate-spin` (`Memverifikasi...` / `Membuat Akun...`) |

---

## 7. Konfigurasi Environment & Mock Mode (`F0.4`)

Gunakan prefix `VITE_` hanya untuk variabel publik yang aman di client (**jangan pernah** menaruh `SUPABASE_SERVICE_ROLE_KEY` atau secret server di frontend):

```env
# frontend/.env.local
VITE_API_BASE_URL=http://localhost:3001
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<supabase-anon-key>

# Opsional: aktifkan mock API saat mengembangkan UI tanpa backend live
VITE_USE_MOCK_API=false

# Opsional: aktifkan tautan & halaman Lupa Kata Sandi hanya jika masuk scope
VITE_ENABLE_PASSWORD_RESET=false
```

**Aturan Mock Mode (`VITE_USE_MOCK_API=true`):**
- Simpan data mock auth di `features/auth/services/authMock.js` (bukan di dalam komponen halaman).
- Bentuk response mock wajib identik dengan envelope `{ ok: true, data, meta }` dan `{ ok: false, error }` pada [docs/openapi.yaml](../../docs/openapi.yaml).
- Sediakan minimal 4 skenario uji mock: Creator aktif, Brand (`verificationStatus: "unverified"`), Admin provisioned, dan akun nonaktif (`403 FORBIDDEN`).

---

## 8. Checklist Penerimaan (Acceptance Criteria `Phase F1`)

- [ ] Halaman `/login` tampil sesuai layout mobile (`375px`) & desktop (`1440px`) pada `auth-guide.pdf` dan token `frontend/design.md`.
- [ ] Halaman `/register` tampil sesuai layout mobile (role cards bertumpuk) & desktop (split 2 kolom dengan ilustrasi + role cards sejajar).
- [ ] Role **Creator** menampilkan 4 field: **Nama Creator**, **Email**, **Password**, dan dropdown **Primary Platform** (`displayName`, `email`, `password`, `primaryPlatform`).
- [ ] Role **Brand** menampilkan 3 field saja: **Nama Brand**, **Email**, dan **Password** (`brandName`, `email`, `password`).
- [ ] Tidak ada opsi self-registration **Admin** di UI maupun request payload.
- [ ] Label **`Belum diverifikasi`** selalu muncul untuk peran/identitas Brand.
- [ ] Validasi input, kredensial salah, loading state submit, logout, session expired, akun nonaktif, dan `403 Forbidden` tertangani dengan baik.
- [ ] Setelah login/register, profil & role selalu diambil dari `GET /api/me` dan mengarahkan Creator, Brand, dan Admin (provisioned) ke workspace shell masing-masing.
- [ ] Responsif mobile & desktop, label form & fokus keyboard aksesibel (`aria-invalid`, `aria-describedby`, `htmlFor`).
