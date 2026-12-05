# Panduan Deploy 2-in-1 Cloudflare Workers — VZ Fit & VZ Health

Satu monorepo Next.js + satu Cloudflare Worker (`vzfithealth`) melayani dua subdomain resmi ekosistem `vz.gay` dengan arsitektur **1 Aplikasi = 1 Database D1 terisolasi** (selaras pola `vzrtc`, `vzdesk`, dan `vzbuilder`):

- **`fit.vz.gay`** → VZ Fit · D1 binding **`DB_FIT`** (`vz_fit_db`, 10 GB APAC)
- **`health.vz.gay`** → VZ Health · D1 binding **`DB_HEALTH`** (`vz_health_db`, 10 GB APAC)

## 1. Instalasi Adapter Cloudflare (untuk Deploy Produksi)

```bash
npm install @opennextjs/cloudflare wrangler
```

## 2. Provisioning 2 Database D1 Terisolasi (APAC) & KV Cache

Cara otomatis satu perintah (seperti `vzbuilder`):

```bash
node scripts/provision-d1.mjs --dry-run
node scripts/provision-d1.mjs
```

Atau secara manual via CLI / Cloudflare Dashboard (pilih lokasi **Asia-Pacific / APAC**):

```bash
npx wrangler d1 create vz_fit_db --location=apac
npx wrangler d1 create vz_health_db --location=apac

npx wrangler d1 execute vz_fit_db --remote --file=cloudflare/schema-fit.sql
npx wrangler d1 execute vz_health_db --remote --file=cloudflare/schema-health.sql

npx wrangler kv namespace create vzfithealth-cache-kv
```

Tempel `database_id` masing-masing (`DB_FIT` & `DB_HEALTH`) dan ID KV ke `wrangler.toml`. `lib/d1Router.ts` juga mendukung *Zero-Friction Auto-DDL* sehingga tabel akan dipastikan tersedia otomatis saat runtime.

## 3. Build & Deploy ke Cloudflare Workers

```bash
npx opennextjs-cloudflare build
npx wrangler deploy
```

## 4. Konfigurasi DNS Cloudflare (`vz.gay`)

Pastikan dua record proxied aktif di zona Cloudflare `vz.gay`:
- `fit` → Proxied (ditangani oleh route `fit.vz.gay/*` di `wrangler.toml`)
- `health` → Proxied (ditangani oleh route `health.vz.gay/*` di `wrangler.toml`)

## 5. Endpoint SEO & Crawler AI

Kedua subdomain otomatis menyediakan dokumen teroptimasi sesuai host aktif:
- `/llms.txt` & `/llms-full.txt`
- `/llvm.txt` & `/llvm-full.txt`
- `/robots.txt` & `/sitemap.xml`
- `/api/pwa-manifest?portal=fit|health`

## 6. Konfigurasi Auth0 Multi-Subdomain (`accounts.vz.gay`)

Aplikasi menggunakan SDK resmi `@auth0/auth0-spa-js` (PKCE, tanpa client secret) dengan isolasi sesi ketat per subdomain (login di `fit.vz.gay` tidak otomatis login di `health.vz.gay`).

Tambahkan URL berikut pada **Auth0 Dashboard → Applications → VZ Apps Ecosystem (`PqjsixbM2v5m1x9BWakveyXx8GuXj0Im`) → Settings**:
- **Allowed Callback URLs**: `https://fit.vz.gay, https://health.vz.gay, http://localhost:3000`
- **Allowed Logout URLs**: `https://fit.vz.gay, https://health.vz.gay, http://localhost:3000`
- **Allowed Web Origins**: `https://fit.vz.gay, https://health.vz.gay, http://localhost:3000`

