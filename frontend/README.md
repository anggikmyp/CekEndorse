# CekEndorse Frontend

Direktori ini disiapkan khusus untuk kode **frontend** CekEndorse agar terpisah dari direktori `backend/`.

## Integrasi dengan Backend

- Kontrak API (OpenAPI 3.1): [../docs/openapi.yaml](../docs/openapi.yaml)
- URL backend lokal default: `http://localhost:3001`
- Pastikan origin frontend (mis. `http://localhost:3000`) terdaftar pada variabel environment `CORS_ALLOWED_ORIGINS` di backend.
