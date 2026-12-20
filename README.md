# CekEndorse

Asisten web berbahasa Indonesia untuk membantu kreator pemula menilai, menegosiasikan, dan mengelola tawaran *endorsement* dengan gerbang persetujuan manusia (*human-in-the-loop*).

## Struktur Repositori

Repositori ini memisahkan pengembangan **backend** dan **frontend** ke direktori terpisah agar masing-masing tim dapat bekerja secara mandiri tanpa konflik kode, dengan kontrak bersama pada `docs/openapi.yaml`.

```text
CekEndorse/
├── backend/                        # Aplikasi API backend (Next.js Route Handlers + TypeScript, Drizzle ORM, Supabase, AI Agent)
├── frontend/                       # Aplikasi frontend React.js (JavaScript, bukan TypeScript) — dikelola tim frontend
├── docs/
│   └── openapi.yaml                # Kontrak API OpenAPI 3.1 (perjanjian backend <-> frontend)
├── .github/workflows/
│   └── backend-ci.yml              # CI khusus backend (lint, typecheck, test, build)
├── CekEndorse.md                    # PRD / SRS produk
├── ARCHITECTURE.md                  # Software Architecture v1.1
├── CekEndorse_Backend_Workflow.md   # Backlog & checklist operasional backend
└── CekEndorse_Frontend_Workflow.md  # Backlog & checklist operasional frontend
```

## Dokumen Acuan Wajib

- PRD: [CekEndorse.md](./CekEndorse.md)
- Arsitektur: [ARCHITECTURE.md](./ARCHITECTURE.md)
- Workflow Backend: [CekEndorse_Backend_Workflow.md](./CekEndorse_Backend_Workflow.md)
- Workflow Frontend: [CekEndorse_Frontend_Workflow.md](./CekEndorse_Frontend_Workflow.md)
- Kontrak API: [docs/openapi.yaml](./docs/openapi.yaml)

## Alur Git Harian Tim

Tim menggunakan **1 repositori utama** dengan **Feature Branch + Pull Request** (jangan push langsung ke `main`):

- **Backend:** `feat/backend-<domain>-<task>` (contoh: `feat/backend-offers-intake`)
- **Frontend:** `feat/frontend-<domain>-<task>` (contoh: `feat/frontend-auth-pages`)
- **Dokumen / QA:** `docs/<topik>` atau `test/<topik>`

```bash
git checkout main
git pull origin main
git checkout -b feat/backend-offers-intake
# ... kerjakan & commit ...
git push -u origin feat/backend-offers-intake
# lalu buka Pull Request ke main di GitHub
```

## Menjalankan Backend Secara Lokal

Lihat panduan lengkap di [backend/README.md](./backend/README.md).
