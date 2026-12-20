# CekEndorse Backend

Aplikasi backend API CekEndorse (Next.js App Router Route Handlers, TypeScript strict mode, Drizzle ORM, Supabase PostgreSQL/Auth, Zod, dan Vitest).

## Menjalankan Secara Lokal

```bash
cd backend
cp .env.example .env.local
npm install
npm run dev
```

Default port backend: `http://localhost:3001` (agar tidak bentrok dengan frontend React.js di port `5173` / `3000`).  
Endpoint pemeriksaan status: `GET http://localhost:3001/api/health`.

## Scripts

- `npm run dev` — Menjalankan server backend lokal di port 3001
- `npm run lint` — Menjalankan ESLint
- `npm run typecheck` — Validasi TypeScript strict (`tsc --noEmit`)
- `npm run test` — Menjalankan seluruh unit & contract test Vitest
- `npm run build` — Build produksi Next.js API
- `npm run db:generate` — Generate Drizzle SQL migration
- `npm run db:migrate` — Jalankan Drizzle migration

## Batas Modul & Keamanan

- Seluruh kode sensitif berada di `server/` dan dilindungi marker `server-only`.
- `SUPABASE_SERVICE_ROLE_KEY` hanya boleh dipakai di `server/auth/supabase-admin.ts` untuk jalur administratif terbatas (metadata-only).
- CORS dikontrol ketat lewat `CORS_ALLOWED_ORIGINS` di `middleware.ts`.
- Tier tool AI (`0`, `1`, `2`) didefinisikan secara permanen di `server/policies/tool-tiers.ts`, bukan dari output model.
- Kontrak API sumber kebenaran berada di `../docs/openapi.yaml`.
