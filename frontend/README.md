# CekEndorse Frontend

Direktori ini disiapkan khusus untuk kode **frontend** CekEndorse menggunakan **React.js (JavaScript, bukan TypeScript)**, terpisah dari direktori `backend/`.

## Integrasi dengan Backend

- **Stack frontend:** React.js (JavaScript / `.jsx`, tanpa TypeScript)
- **Workflow & Checklist Frontend:** [../CekEndorse_Frontend_Workflow.md](../CekEndorse_Frontend_Workflow.md)
- **Kontrak API (OpenAPI 3.1):** [../docs/openapi.yaml](../docs/openapi.yaml)
- **URL backend lokal default:** `http://localhost:3001`
- **CORS lokal bawaan backend:** sudah mengizinkan `http://localhost:5173` (Vite React.js) dan `http://localhost:3000` (ubah lewat `CORS_ALLOWED_ORIGINS` di `backend/.env.local` jika memakai port lain).
- **Autentikasi:** gunakan Supabase Auth di frontend, lalu kirim header `Authorization: Bearer <access_token>` ke endpoint privat backend.
