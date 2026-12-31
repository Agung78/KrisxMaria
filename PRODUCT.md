# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro + Vercel (with free Neon Postgres via `@neondatabase/serverless` for live RSVP & *Ucapan*)

## Users

Wedding guests of Maria Jayanti Ginting & Christopher Pelayo Harsamto — primarily receiving the invitation link via WhatsApp on mobile phones in Indonesia/Bali, plus desktop viewers. Their job is to feel honored by a bespoke invitation, read the ceremony and reception schedule, navigate to the Gianyar venues, save the date, and confirm attendance or send wishes.

## Product Purpose

Digital wedding invitation for the Catholic Holy Matrimony (*Sakramen Perkawinan*) and Reception (*Resepsi Pernikahan*) of Maria & Chris on Senin, 8 Februari 2027 in Gianyar, Bali — designed as an unforgettable, gallery-grade interactive experience rather than a generic wedding template.

## Positioning

Translates the couple's actual physical Balinese Candi Bentar gate-fold invitation (deep burgundy embossed texture, gilded gold foil, Balinese ukiran & songket motif) and Catholic-Balinese Gianyar wedding into a tactile, interactive web experience combining a parting Candi Bentar threshold with an illuminated woven *songket* chapter scroll.

## Operating Context

Primarily shared via personalized WhatsApp links (`?to=Nama+Tamu`) and opened on mobile browsers (iOS Safari / Android Chrome) on Indonesian mobile networks, plus desktop browsers.

## Capabilities and Constraints

- **Confirmed event facts (exact copy — never invent or alter):**
  - Bride: **Maria Jayanti Ginting** (Maria / MJ), Putri kedua dari **Bapak Alfonsus Marwoto Ginting** & **Ibu Rosa Margaretha**
  - Groom: **Christopher Pelayo Harsamto** (Chris), Putra pertama dari **Bapak David Harsamto** & **Ibu Ni Nyoman Veronica Candra**
  - Date: **Senin, 8 Februari 2027**
  - *Sakramen Perkawinan*: **11.00 WITA**, **Gereja Santa Maria Ratu Rosari, Gianyar**, Jl. Mulawarman No.92A, Abianbase, Kec. Gianyar, Kabupaten Gianyar, Bali 80515
  - *Resepsi Pernikahan*: **18.00 – 21.00 WITA**, **Taman Prakerti Bhuana**, Jl. Gn. Agung No. 168, Beng, Kec. Gianyar, Kab. Gianyar, Bali
- **Assets constraint:** Complete experience using only the engagement portraits supplied in `assets/` (and their clean studio-retouched versions embedded inside `assets/Maria & Chris.pdf`), architected cleanly so more pre-wedding photos can be added later via `src/data/wedding.ts`.
- **Language:** Bahasa Indonesia primary (matching `assets/details.md` and `assets/Maria & Chris.pdf`).
- **Confirmed ON (v1 scope):**
  - Parting Balinese **Candi Bentar** cover threshold with personalized `?to=Nama+Tamu` greeting.
  - Persistent woven-gold **Balinese songket** left-edge chapter progress & navigation rail (`SAMPUL`, `MEMPELAI`, `ACARA`, `RSVP`).
  - Live countdown to `8 Februari 2027 11.00 WITA`.
  - Direct Google Maps links for both Gianyar venues.
  - One-tap Add-to-Calendar (`.ics` download + Google Calendar link) for both events.
  - **Live RSVP & *Ucapan* (Wishes) wall** backed by free **Neon Postgres** via an Astro serverless API route (`/api/rsvp`) on Vercel, with local file-backed fallback during dev when `DATABASE_URL` is unset.
  - Background **Balinese gamelan/rindik** audio (`public/audio/gamelan-bali.mp3`, transcoded from CC0 1.0 `Bali_xylophone.ogg` on Wikimedia Commons) triggered on gate open with a floating play/pause toggle.
- **Confirmed OFF (non-goals for v1 unless requested later):**
  - Digital Gift / *Amplop Digital* (bank account / QRIS).
  - English bilingual toggle (`ID | EN`).
  - Note: omit the top-right `ID | EN` control depicted in the Comp 2 north-star mockup during implementation so no dead/unrequested UI ships.

## Brand Commitments

Binding reference to the physical invitation in `assets/Maria & Chris.pdf` and `assets/WhatsApp Image 2026-12-31 at 7.41.08 PM.jpeg` — specifically echoing the **Balinese Candi Bentar gate-fold**, **deep burgundy/maroon + gilded gold foil**, Balinese ukiran crest, and songket border heritage, elevated into a modern high-craft digital experience.

## Evidence on Hand

- `assets/details.md` — official couple, parent, date, time, and venue details
- `assets/Maria & Chris.pdf` — physical printed invitation design (ivory/gold & burgundy/gold colorways, Candi Bentar clasp, Balinese crest, full reception street address `Jl. Gn. Agung No. 168, Beng`, plus 3 cleanly retouched studio portraits embedded inside the PDF)
- `assets/WhatsApp Image 2026-12-31 at 7.41.08 PM.jpeg` — physical gate-fold foil card finish reference
- `assets/20261223_174541.jpg.jpeg` & `assets/20261223_175744.jpg.jpeg` — raw engagement portraits (EXIF orientation 6)
- **Absences not to fabricate:** Additional pre-wedding photos, love story timeline dates, bank account/QRIS details, dress code, or audio tracks not supplied by the couple.

## Product Principles

1. Tactile ceremonial threshold over generic landing-page hero.
2. Complete and monumental with 2 portraits, never sparse or placeholder-filled.
3. Mobile-first WhatsApp legibility and fast loading without sacrificing visual richness.
4. Authentic Balinese-Catholic cultural specificity over generic floral wedding clichés.
