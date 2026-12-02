# Desain sumber
- Satu modul ESM `handlers` dengan fungsi per endpoint; Response JSON + header cache-control.
- Cloudflare Pages Functions (functions/api/*.js) hanya membungkus handler.
- server.mjs menyajikan public/ + /api/* untuk pengembangan lokal.
