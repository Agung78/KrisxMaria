# Design Specification — Maria & Chris Digital Wedding Invitation (`KrisxMaria`)

**Date:** 2026-12-31
**Status:** Pending user approval (Hard Gate before Astro scaffolding & code)
**Stack:** Astro 5 + Vercel (`@astrojs/vercel`) + Free Neon Postgres (`@neondatabase/serverless`)
**Impeccable Direction Seed:** `seed:1f10f16757db04a2`
**Primary North-Star Comp:** [comp-2-songket-folio.png](file:///Users/heyrcg/Documents/Works/self/KrisxMaria/.impeccable/mocks/comp-2-songket-folio.png)
**Gate-Cover Companion Comp:** [comp-1-threshold.png](file:///Users/heyrcg/Documents/Works/self/KrisxMaria/.impeccable/mocks/comp-1-threshold.png)

---

## 1. Intent & Why

Most Indonesian *undangan digital* websites look indistinguishable: generic watercolor flowers, cursive body text, auto-playing audio, floating heart/petal particles, fake "Our Love Story" timelines, and rounded SaaS-style cards.

Maria & Chris already own an extraordinary physical invitation heritage in `assets/Maria & Chris.pdf`: a deep oxblood-burgundy embossed damask gate-fold card clasped by a sculpted brushed-gold **Balinese Candi Bentar** split gate, accented with Balinese **ukiran** filigree, **songket** borders, and a Catholic-Balinese wedding arc in Gianyar.

The goal of this site is simple: when a guest taps their personalized WhatsApp link on a phone, it should feel like **parting a heavy heirloom Balinese invitation from a collector's monograph**—reverent, unmistakably Bali-Gianyar, razor-sharp to read with one thumb, and backed by a real live RSVP & *Ucapan* wall at **$0/month** on Vercel + Neon Postgres.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Unforgettable ceremonial threshold:** Tapping `Buka Undangan` physically parts the sculpted antique-gold Balinese Candi Bentar split gate outward (900ms exponential ease-out; instant with `prefers-reduced-motion: reduce`).
- **3-second clarity on mobile WhatsApp:** Guest immediately sees who is inviting, who is honored (`?to=Nama+Tamu`), when (`Senin, 8 Februari 2027`), where (Gianyar, Bali), and the primary action (`Buka Undangan` / `Konfirmasi Kehadiran`).
- **Complete and monumental with 2 studio portraits:** No sparse sections or empty gallery placeholders; frames the PDF's studio-retouched portraits like gallery plates, with a clean `src/data/wedding.ts` array ready for future pre-wedding photos.
- **Real, free live RSVP & *Ucapan* wall:** Persistent submissions stored in Neon Postgres Free Tier (0.5 GB free forever, 1-click Vercel integration) with a zero-config local JSON fallback during development.
- **Fast, accessible, 60fps mobile experience:** Static CDN-rendered HTML via Astro on Vercel (`prerender = false` only on `/api/rsvp`), self-hosted webfonts, optimized images, WCAG AA contrast (`>= 4.5:1` body, `>= 3:1` large display), crisp keyboard focus states.

### Non-Goals (Explicitly Out of Scope for v1)
- Background music player / audio toggle (no audio asset chosen).
- Digital Gift / *Amplop Digital* (no bank account or QRIS details supplied).
- English bilingual toggle (`ID | EN`) — Bahasa Indonesia only in v1 (so the `ID | EN` and music icon visible in Comp 2's top-right corner will intentionally be omitted rather than rendered as dead controls).
- Fabricated "Love Story" timeline, dress code, or unverified hotel/travel recommendations.
- Multi-photo masonry gallery grid with placeholder images.

### Anti-Goals (Immediate Failure Even If Code Works)
- Generic floral stock illustrations, floating petals/sparkles, or bouncy fade-up animations on every `div`.
- Cluttered fixed bottom navigation bar with 5–6 icons.
- Nested rounded cards or SaaS metric strips.
- Reflex AI fonts (`Playfair Display`, `Cormorant`, `Lora`, `Inter`, `DM Serif`, `Space Grotesk`).
- Raw unedited phone shots (with yellow wall, stairs, and framed wall photo) when clean studio-retouched portraits exist inside the PDF.
- Dead buttons, invented claims, or broken mobile crops across heads/faces.

---

## 3. Confirmed Event & Family Truth (Exact Copy — Zero Invention)

All text comes verbatim from `assets/details.md` and `assets/Maria & Chris.pdf`:

- **Bride (Mempelai Wanita):**
  - Full name: **Maria Jayanti Ginting**
  - Nickname: Maria / MJ
  - Lineage: *Putri kedua dari* **Bapak Alfonsus Marwoto Ginting** & **Ibu Rosa Margaretha**
- **Groom (Mempelai Pria):**
  - Full name: **Christopher Pelayo Harsamto**
  - Nickname: Chris
  - Lineage: *Putra pertama dari* **Bapak David Harsamto** & **Ibu Ni Nyoman Veronica Candra**
- **Date:** **Senin, 8 Februari 2027**
- **Act I — *Sakramen Perkawinan*:**
  - Time: **11.00 WITA**
  - Venue: **Gereja Santa Maria Ratu Rosari, Gianyar**
  - Address: Jl. Mulawarman No.92A, Abianbase, Kec. Gianyar, Kabupaten Gianyar, Bali 80515
- **Act II — *Resepsi Pernikahan*:**
  - Time: **18.00 – 21.00 WITA**
  - Venue: **Taman Prakerti Bhuana**
  - Address: Jl. Gn. Agung No. 168, Beng, Kec. Gianyar, Kab. Gianyar, Bali
- **Closing Families:**
  - *Keluarga Besar Bapak Alfonsus Marwoto Ginting & Ibu Rosa Margaretha*
  - *Keluarga Besar Bapak David Harsamto & Ibu Ni Nyoman Veronica Candra*

---

## 4. Approaches Considered & Selected Direction

| Approach | Summary | Tradeoff | Status |
|---|---|---|---|
| **Approach A — Candi Bentar × Songket Scroll** | Parting Balinese Candi Bentar gate cover (Comp 1) opening onto an illuminated maroon-noir scroll with a persistent woven-gold *songket* left chapter rail, carved *ukiran* arch portrait, towering `08 · 02 · 2027` numerals, and a Two-Act Gianyar daylight-to-evening transition (Comp 2). | Bolder and more editorial than standard centered invites, while keeping large high-contrast Indonesian text effortless to read. | **Selected** |
| **Approach B — The Candi Bentar Threshold** | Pure symmetrical luxury matching Comp 1 line-for-line, alternating burgundy damask and ivory bands. | Safest 1-to-1 twin of the printed card, but less surprising and distinctive. | Declined |
| **Approach C — Royal Gianyar Monograph** | Exhibition art-book spread matching Comp 3 — instant access with burgundy crest and cotton-paper tabular schedule, no cover lock. | Highest editorial restraint and fastest scan, but gives up the ceremonial gate-opening moment. | Declined |

**Why Approach A wins:** It honors the family's physical gate-fold card *and* delivers an unmistakable, Awwwards-caliber interactive digital scroll tailored specifically to Gianyar's morning sacrament (11.00 WITA) and evening reception (18.00–21.00 WITA).

---

## 5. Visual System & Self-Hosted Typography

### Color Tokens (`src/styles/tokens.css`)
- `--bg-oxblood: #2A0B10` — Deep lacquered maroon-noir primary ground
- `--bg-burgundy: #4A141C` — Embossed damask cover & evening reception plate
- `--bg-burgundy-deep: #3A0F16` — Secondary dark surface / form surface
- `--bg-ivory: #F6EFE1` — Warm gilded cotton paper (*Act I — Sakramen Perkawinan* daylight plate)
- `--ink-champagne: #F3E7D2` — Primary high-contrast light ink on dark oxblood/burgundy
- `--ink-burgundy: #360E14` — Primary dark ink on ivory cotton paper & solid gold buttons
- `--ink-muted-dark: #D2B892` — Secondary labels/addresses on dark surfaces (AA contrast on `#2A0B10`)
- `--ink-muted-light: #6B3A40` — Secondary labels/addresses on ivory surfaces (AA contrast on `#F6EFE1`)
- `--gold-foil: #D4AE5E` — Brushed antique gold accent, borders, active Songket indicator, CTA fill
- `--gold-deep: #9E762E` — Shadowed gold foil tone, pressed bevel, hairline rules

### Typography (Self-Hosted from `public/fonts/`)
Fetched cleanly via `impeccable font-fetch` and served locally with `@font-face` (zero external Google Fonts runtime dependency, instant LCP):
- **Display & Sculptural Numerals** (`Maria & Chris`, `08 · 02 · 2027`, chapter titles): **Bodoni Moda** (optical-size Didone serif, 400–600, `tabular-nums` for dates/countdown)
- **Ceremonial Body & Formal Names** (inviting prose, couple full names, parents, *Ucapan* quotes): **Baskervville** (classic book serif, 400 + italic)
- **UI Chrome, Songket Rail, Controls, Addresses, Times**: **Hanken Grotesk** (400–600, `tabular-nums` for `11.00 WITA`, `18.00 – 21.00 WITA`, and countdown digits)

---

## 6. Page Architecture & Two-Act Gianyar Scroll Rhythm

Target viewports: **390×844 mobile-first** (primary WhatsApp experience) scaling fluidly to **1440×900+ desktop** (editorial two-column asymmetric rhythm with the left *songket* rail expanded gracefully and generous negative space).

1. **Threshold Cover Overlay (`#sampul`) — Companion Comp 1**
   - Full-viewport (`100dvh`) embossed oxblood-burgundy damask silk.
   - Left and right sculpted brushed-gold **Balinese Candi Bentar** split-gate plates locked at center seam over a faint preview frame of the couple.
   - Centered engraved gold hairline cartouche displaying personalized guest name from `?to=Nama+Tamu` (sanitized plain text, fallback: `Bapak/Ibu/Saudara/i`).
   - Display serif `Maria & Chris`, concise date line `Senin, 8 Februari 2027 · Gianyar, Bali`, and prominent burnished-gold button **`Buka Undangan`**.
   - **Signature interaction:** Tapping `Buka Undangan` slides both Candi Bentar halves outward (`translateX(-105%)` / `translateX(105%)`, `900ms cubic-bezier(0.16, 1, 0.3, 1)`), gently fades the seam, unlocks body scroll, and reveals Chapter 1 beneath. Sets `sessionStorage` optional flag? No—re-shows cleanly on fresh open so every guest experiences the gate, with a quiet footer button (`Tutup & Buka Ulang Gerbang`) to replay.

2. **Persistent Woven Songket Spine Rail**
   - Fixed vertical left-edge woven antique-gold Balinese **songket** textile strip (`44px` wide on mobile, `68px` wide on desktop) — matching Comp 2.
   - Rotated vertical chapter links (`writing-mode: vertical-rl; transform: rotate(180deg)`): **`SAMPUL`**, **`MEMPELAI`**, **`ACARA`**, **`RSVP`**.
   - Live `IntersectionObserver` highlights the active chapter with a solid deep-maroon vertical bar beside the label. No bottom floating nav bar.

3. **Chapter 1 — Opening Spread (`#sampul-dalam`) — Primary Comp 2**
   - Deep lacquered maroon-noir ground (`#2A0B10`) with subtle woven texture.
   - Upper-right focal zone: upright studio standing portrait (`studio-standing-sepia.png`) framed inside a finely carved antique-gold **Balinese *ukiran* arch** plate.
   - Overlapping the lower-left edge of the arch: towering ivory **Bodoni Moda** display numerals stacked vertically: **`08 ·` / `02 ·` / `2027`**.
   - Left-aligned beneath: luminous champagne **`Maria & Chris`**, `Gianyar, Bali — Senin, 8 Februari 2027`, live compact WITA **countdown strip** (`Hari · Jam · Menit · Detik`, tabular numerals, updates every 1s with graceful `"Hari Bahagia Telah Tiba"` state on/after Feb 8, 2027 11.00 WITA), and two crisp hairline quick-jump buttons side by side:
     - `Gereja Santa Maria Ratu Rosari · 11.00 →` (scrolls to Act I)
     - `Taman Prakerti Bhuana · 18.00 →` (scrolls to Act II)
   - *Clean scope discipline:* Top-right `ID | EN` and music buttons from Comp 2 are intentionally omitted in v1.

4. **Chapter 2 — Mempelai & Keluarga Besar (`#mempelai`)**
   - Centered authentic engraved Balinese crest plate (`balinese-crest.png`) with `Maria & Chris` filigree heritage above formal Indonesian opening blessing (*"Dengan penuh sukacita dan rasa syukur, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri sakramen perkawinan dan resepsi pernikahan putra dan putri kami:"*).
   - Asymmetric gallery plate presenting the retouched burgundy-drape seated portrait (`studio-seated-burgundy.png`) framed by fine antique-gold hairline border (zero rounded SaaS card).
   - Structured couple blocks for **Maria Jayanti Ginting** (*Putri kedua dari Bapak Alfonsus Marwoto Ginting & Ibu Rosa Margaretha*) and **Christopher Pelayo Harsamto** (*Putra pertama dari Bapak David Harsamto & Ibu Ni Nyoman Veronica Candra*), separated by a quiet ampersand (`&`) rather than matching icon cards.
   - Powered by `src/data/wedding.ts` so future pre-wedding photos can be added as extra gallery plates in one array edit.

5. **Chapter 3 — Dua Babak Acara di Gianyar (`#acara`)**
   - **Act I — Daylight (Warm Ivory Cotton Paper `#F6EFE1` plate):**
     - Sharp woven *songket* horizontal trim transitioning from maroon-noir to luminous ivory cotton paper.
     - **Sakramen Perkawinan** — `Senin, 8 Februari 2027` · **`11.00 WITA`**
     - **Gereja Santa Maria Ratu Rosari, Gianyar** — `Jl. Mulawarman No.92A, Abianbase, Kec. Gianyar, Kabupaten Gianyar, Bali 80515`
     - Actions: **`Buka Google Maps`** (exact Google Maps search URL) + **`Simpan ke Kalender`** (downloads `maria-chris-sakramen.ics` + secondary Google Calendar link).
   - **Act II — Evening (Deep Burgundy & Gold `#3A0F16` plate):**
     - Crisp horizontal gold hairline & subtle *songket* band transition into evening burgundy.
     - **Resepsi Pernikahan** — `Senin, 8 Februari 2027` · **`18.00 – 21.00 WITA`**
     - **Taman Prakerti Bhuana** — `Jl. Gn. Agung No. 168, Beng, Kec. Gianyar, Kab. Gianyar, Bali`
     - Actions: **`Buka Google Maps`** (exact Google Maps search URL) + **`Simpan ke Kalender`** (downloads `maria-chris-resepsi.ics` + secondary Google Calendar link).

6. **Chapter 4 — Konfirmasi Kehadiran & Doa Restu (`#rsvp`)**
   - Engraved dark-burgundy RSVP form inside hairline antique-gold borders (sharp architectural corners, no pillow-rounded inputs):
     - **Nama Tamu** (text input, auto-prefilled from `?to=` URL param, required, max 120 chars)
     - **Konfirmasi Kehadiran** (segmented tactile buttons: `Hadir`, `Tidak Hadir`, `Masih Ragu`)
     - **Jumlah Tamu** (`1`–`5`, auto-disabled/hidden when `Tidak Hadir`)
     - **Acara yang Dihadiri** (`Sakramen Perkawinan`, `Resepsi Pernikahan`, `Keduanya` — auto-hidden when `Tidak Hadir`)
     - **Ucapan & Doa Restu** (textarea, optional, max 500 chars)
     - Hidden anti-spam honeypot field (`website`)
     - Submit CTA: burnished gold **`Kirim Konfirmasi & Ucapan`** with inline loading, validation, success, and recoverable error states.
   - **Live *Ucapan* Wall:**
     - Real-time tally strip showing total responses (`Hadir` guest count, `Ucapan` count — tabular numerals).
     - Scrollable list of submitted blessings rendered safely via DOM `textContent` (zero `innerHTML` injection), styled as calm editorial hairline entries (guest name, attendance mark, event choice, message, relative Indonesian timestamp).
     - Empty state invites the first blessing warmly (*"Jadilah yang pertama mengirimkan doa restu untuk Maria & Chris."*).

7. **Closing Plate (Footer)**
   - Warm closing gratitude message (*"Merupakan suatu kehormatan dan kebahagiaan bagi apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu kepada kedua mempelai."*).
   - Paired *Keluarga Besar* signatures mirroring the physical card.
   - Quiet hairline link: **`Buka Ulang Gerbang`** (smooth-scrolls to top and replays the Candi Bentar threshold).

---

## 7. Plate & Media Asset Strategy

- **Couple Portraits (Real Photos — Zero Fabrication):**
  - Source: Clean studio-retouched PDF extracts (`studio-standing-sepia.png` and `studio-seated-burgundy.png`, copied into `src/assets/photos/` and served via Astro `<Image />` as WebP/AVIF with fallback).
  - Originals in `assets/` remain untouched.
- **Authored Cultural Plates (High-Res Transparent PNGs with Provenance):**
  - Generated / refined from the physical PDF artwork (`candi-bentar-ref.png`, `balinese-crest-ref.png`, `pdf-burgundy-cover.png`) during the Impeccable `plates` phase with `impeccable embed-prompt` provenance recorded inside every raster:
    - `public/plates/candi-bentar-left.png` & `candi-bentar-right.png` (transparent PNG cutout halves, exact vertical split seam)
    - `public/plates/ukiran-arch.png` (transparent PNG carved antique-gold Balinese arch frame for the opening portrait)
    - `public/plates/balinese-crest.png` (transparent PNG gold Barong/Tedung/Penjor crest for *Mempelai*)
    - `public/plates/songket-rail-tile.png` (seamless vertical woven antique-gold songket textile tile)
    - `public/plates/damask-tile.png` (seamless oxblood-burgundy embossed damask silk tile)
- **Icons:** Minimal single-color crisp inline SVG icons (`<= 24px`, consistent 1.5px stroke) for map pin, calendar, arrow, check, and close — zero emoji.

---

## 8. Technical Stack & Free Neon Postgres Architecture

- **Framework:** Astro 5 (`output: 'static'`) + `@astrojs/vercel` adapter so the invitation HTML/CSS/assets deploy as a blazing-fast static bundle on Vercel's edge CDN, while `/api/rsvp` alone runs serverlessly (`export const prerender = false`).
- **Database (Free Forever Tier):** **Neon Postgres** (`@neondatabase/serverless`, 0.5 GB free tier with Vercel Marketplace 1-click provisioning):
  ```sql
  CREATE TABLE IF NOT EXISTS rsvps (
    id SERIAL PRIMARY KEY,
    guest_name TEXT NOT NULL,
    attendance TEXT NOT NULL CHECK (attendance IN ('hadir', 'tidak_hadir', 'ragu')),
    guest_count INTEGER NOT NULL DEFAULT 1 CHECK (guest_count BETWEEN 0 AND 5),
    event_choice TEXT NOT NULL DEFAULT 'keduanya' CHECK (event_choice IN ('sakramen', 'resepsi', 'keduanya', 'none')),
    message TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  ```
- **API Route (`src/pages/api/rsvp.ts`):**
  - `GET /api/rsvp`: Returns `{ entries, summary: { totalResponses, attendingGuests, attendingCount, wishesCount } }` ordered newest-first (capped at 200 entries).
  - `POST /api/rsvp`: Validates JSON body (trimmed lengths, allowed enums, honeypot check), inserts parameterized SQL row, returns `201 Created` with the created entry and updated summary.
  - **Local dev fallback (`src/lib/rsvp-store.ts`):** If `DATABASE_URL` is absent during `astro dev`, persists to a gitignored `.dev-rsvps.json` file so local testing works end-to-end immediately with zero cloud credentials required; in production without `DATABASE_URL`, returns a clear HTTP `503` JSON error rather than silently losing guest RSVPs.
- **Calendar Files:** Generated cleanly as downloadable `.ics` files in `public/calendar/sakramen.ics` and `public/calendar/resepsi.ics` (with exact `TZID=Asia/Makassar` / UTC offsets for WITA `UTC+8`) plus Google Calendar deep links.
- **WhatsApp Link Sharing Helper:** Personalized `?to=Nama+Tamu` parsed cleanly client-side via `URLSearchParams` (capped at 80 chars, plain `textContent`), plus static Open Graph meta tags (`og:title`, `og:description`, `og:image`) so links look rich when pasted in WhatsApp chats!

---

## 9. What's Left to the Builder (Minor Calls Settled)

- Exact CSS spacing clamps, responsive grid breakpoints, and smooth-scroll offset calculations so sticky/fixed *songket* rail never overlaps text on 360px–1920px screens.
- Subtle image sharpening & WebP export quality settings for the two studio portraits (preserving natural skin tones).
- Lightweight **share link copy helper** (`README.md` note on formatting `?to=Budi+%26+Sari` URLs for WhatsApp broadcasting).
- Three-step **Neon Free Tier + Vercel deploy guide** inside `README.md`.

---

## 10. Verification Plan (Post-Approval Build)

1. **Impeccable phased gates:** `build-phase advance` through `spec` → `plates` → `hero` → `sections` → `motion` → `responsive` → `review`.
2. **Type & static build:** `astro check` + `astro build` pass cleanly with zero errors.
3. **Static detector:** `impeccable detect --json` flags zero blocking issues.
4. **Functional verification:**
   - Gate cover opens & replays cleanly; `prefers-reduced-motion: reduce` respects instant transition.
   - `?to=Bapak+Budi+%26+Ibu+Sari` personalizes both the cover cartouche and RSVP name input safely (including XSS test strings like `<img src=x onerror=alert(1)>`).
   - Countdown renders accurate WITA delta.
   - Both `.ics` downloads parse cleanly and Google Maps URLs point to exact Gianyar addresses.
   - `GET /api/rsvp` and `POST /api/rsvp` work end-to-end (validation errors, honeypot rejection, persistence, live summary update, safe rendering).
5. **Visual verification:** Headless browser screenshots at `390×844` (cover, opened hero, *Mempelai*, Act I ivory, Act II burgundy, RSVP) and `1440×900` desktop inspected directly with `read_file`.
