# Maria & Chris — Digital Wedding Invitation

Undangan pernikahan digital **Maria Jayanti Ginting & Christopher Pelayo Harsamto** (Senin, 8 Februari 2027 · Gianyar, Bali), dibangun dengan **Astro 5**, **Vercel**, dan **Neon Postgres (Free Tier)**.

## Local Development

```bash
pnpm install
pnpm dev
```

Buka `http://localhost:4321` — atau coba tautan personalisasi WhatsApp:
`http://localhost:4321/?to=Bapak+Budi+%26+Ibu+Sari`

Selama development tanpa `DATABASE_URL`, RSVP dan *Ucapan* otomatis tersimpan di `.dev-rsvps.json` (gitignored).

## Format Tautan Personalisasi WhatsApp

Gunakan parameter `?to=` dengan spasi diganti `+` (atau `%20`) dan `&` diganti `%26`:

- `https://domain-anda.vercel.app/?to=Bapak+Budi+%26+Ibu+Sari`
- `https://domain-anda.vercel.app/?to=Keluarga+Besar+Santoso`

Nama tamu akan otomatis muncul pada sampul gerbang Candi Bentar **dan** mengisi kolom nama pada formulir RSVP.

## Deploy Gratis ke Vercel + Neon Postgres

1. Push repo ini ke GitHub dan import ke **Vercel** (framework terdeteksi otomatis sebagai **Astro**).
2. Di dashboard project Vercel → tab **Storage** → **Create Database** → pilih **Neon** (Free Tier: 0.5 GB gratis selamanya, tanpa kartu kredit).
3. Vercel otomatis menambahkan environment variable `DATABASE_URL`. Tambahkan juga `CONTACTS_ADMIN_KEY` (kunci rahasia untuk membuka halaman `/contact` dan `/api/contacts` di produksi).
4. Jalankan **Redeploy** sekali. Tabel `rsvps` dan `contacts` dibuat otomatis saat request pertama, atau jalankan [db/schema.sql](db/schema.sql) sekali di Neon SQL Editor lalu set `SKIP_SCHEMA_INIT=1` untuk menghindari DDL di cold start.

## Menambahkan Foto Pre-Wedding Baru

1. Taruh foto baru di `src/assets/photos/`.
2. Tambahkan entri di array `portraits` pada [src/data/wedding.ts](src/data/wedding.ts) dan tampilkan lewat `<Image />` agar otomatis dioptimasi Astro.

## Scripts

- `pnpm dev` — jalankan server lokal
- `pnpm check` — type-check Astro & TypeScript
- `pnpm build` — build statis + fungsi serverless Vercel
- `pnpm preview` — pratinjau hasil build
