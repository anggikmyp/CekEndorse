# CekEndorse Frontend

Direktori `frontend/` berisi aplikasi antarmuka pengguna (**SPA**) untuk **CekEndorse** yang dibangun menggunakan **React.js (JavaScript / `.jsx`, tanpa TypeScript)**. Pengembangan frontend dipisahkan penuh dari `backend/` agar tim dapat bekerja secara mandiri dengan kontrak bersama pada [docs/openapi.yaml](../docs/openapi.yaml).

---

## Tech Stack

| Kategori | Teknologi |
|---|---|
| Framework UI | React 19 (JavaScript / `.jsx`) |
| Build Tool & Dev Server | Vite 8 (port default `5173`) |
| Styling | Tailwind CSS v4.3 (`@tailwindcss/vite`) |
| Routing | React Router v7 (`react-router-dom`) |
| Ikon | Lucide React (`lucide-react`) |
| Autentikasi Client | Supabase Auth JS (`@supabase/supabase-js`) |
| Linter | ESLint |

---

## Prasyarat

Sebelum memulai, pastikan di komputer Anda sudah terpasang:
- **Node.js** `v20+` (disarankan `v22 LTS`)
- **npm** `v9+`
- **Git**

Cek versi di terminal:

```bash
node -v
npm -v
```

---

## Instalasi

1. Masuk ke direktori `frontend/`:
   ```bash
   cd frontend
   ```
2. Install seluruh dependency yang terdaftar di `package.json`:
   ```bash
   npm install
   ```

---

## Konfigurasi Environment (`.env.local`)

Buat file baru bernama **`frontend/.env.local`** (file ini sudah diabaikan oleh `.gitignore` dan **jangan pernah** di-commit ke Git):

```env
# URL server backend lokal
VITE_API_BASE_URL=http://localhost:3001

# Konfigurasi Supabase (ambil nilai yang sama dari backend/.env.local)
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<supabase-anon-key>

# Mode API:
# - true  = pakai simulasi lokal (bisa jalan tanpa menyalakan backend/Supabase)
# - false = terhubung langsung ke backend & Supabase asli
VITE_USE_MOCK_API=false
```

> **⚠️ Aturan Keamanan:** Jangan pernah menaruh secret server (seperti `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, atau `RESEND_API_KEY`) pada file environment frontend maupun variabel berawalan `VITE_`.

---

## Cara Menjalankan

### 1. Menjalankan Dev Server

```bash
cd frontend
npm run dev
```

Aplikasi akan berjalan di **`http://localhost:5173`**.

- **Jika `VITE_USE_MOCK_API=false` (Live Mode):** Pastikan server backend juga berjalan di `http://localhost:3001` (lihat panduan di [backend/README.md](../backend/README.md)).
- **Jika `VITE_USE_MOCK_API=true` (Mock Mode):** Frontend dapat langsung dijalankan tanpa backend. Akun demo bawaan untuk uji login:
  - **Creator:** `nadya@pratama.id` / `password123`
  - **Brand:** `partnership@kopisenja.id` / `password123`
  - **Akun Nonaktif (`403`):** `nonaktif@cekendorse.id`

### 2. Perintah Lain yang Sering Dipakai

```bash
npm run lint     # Menjalankan pemeriksaan ESLint
npm run build    # Build produksi ke folder dist/
npm run preview  # Pratinjau hasil build produksi secara lokal
```

---

## Struktur Folder `src/`

Import internal menggunakan alias **`@/`** yang mengarah ke `frontend/src/` (dikonfigurasi di `vite.config.js` dan `jsconfig.json`).

```text
frontend/src/
├── assets/               # Aset statis (SVG ilustrasi, gambar)
├── components/
│   └── ui/               # Komponen UI reusable (Button, BentoField, BentoSelect, InlineAlert, StatusBadge)
├── features/             # Modul per domain fitur (komponen, context, service, validasi, konstanta)
│   └── auth/             # Logika autentikasi, validasi, mock adapter, & role guard
├── lib/                  # Utilitas infrastruktur inti (apiClient.js, supabase.js)
├── pages/                # Halaman per rute (auth/, creator/, brand/, admin/)
├── routes/               # Konfigurasi React Router (AppRouter.jsx)
├── index.css             # Entry Tailwind CSS v4 & token tema (@theme)
├── App.jsx               # Root component
└── main.jsx              # Entry point React DOM
```

---

## Integrasi dengan Backend

- **Kontrak API (OpenAPI 3.1):** [../docs/openapi.yaml](../docs/openapi.yaml)
- **Arsitektur Sistem:** [../ARCHITECTURE.md](../ARCHITECTURE.md)
- **URL Backend Lokal Default:** `http://localhost:3001`
- **CORS Lokal:** Backend sudah mengizinkan origin `http://localhost:5173` dan `http://localhost:3000` (dapat diubah via `CORS_ALLOWED_ORIGINS` di `backend/.env.local`).
- **Autentikasi & Otorisasi:**
  - Registrasi akun publik dikirim ke endpoint backend (`POST /api/auth/register/creator` atau `POST /api/auth/register/brand`).
  - Login menggunakan Supabase Auth di frontend, lalu mengirim header `Authorization: Bearer <access_token>` ke endpoint privat backend (termasuk `GET /api/me` sebagai sumber kebenaran role & status akun).
