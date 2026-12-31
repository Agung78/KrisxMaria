# Design System — Maria & Chris (`KrisxMaria`)

This document records the built visual system for the digital wedding invitation of **Maria Jayanti Ginting & Christopher Pelayo Harsamto** (`seed:1f10f16757db04a2`), combining the parting Balinese **Candi Bentar** cover threshold with the illuminated woven **Songket** chapter scroll.

## Visual World & Heritage

Grounded directly in the couple's physical invitation ([assets/Maria & Chris.pdf](assets/Maria%20&%20Chris.pdf)) and engagement attire (gold kebaya, black-gold batik, burgundy drapery):

- **Oxblood & Burgundy Damask** (`#2A0B10`, `#4A141C`, `#3A0F16`): deep lacquered velvet ground and embossed floral silk cover.
- **Brushed Antique Gold Foil** (`#D4AE5E`, `#E4C47A`, `#9E762E`): Balinese Candi Bentar split gate, *ukiran* portrait arch, authentic crest, woven *songket* rail, hairline rules, and primary actions.
- **Warm Gilded Cotton Ivory** (`#F6EFE1`, `#EDE3CF`): daylight paper plate reserved for Act I (*Sakramen Perkawinan · 11.00 WITA*) before deepening into evening burgundy for Act II (*Resepsi Pernikahan · 18.00 – 21.00 WITA*).

## Typography (Self-Hosted via `@fontsource`)

- **Display & Sculptural Numerals** (`--font-display`): `Bodoni Moda Variable` — high-contrast Didone serif for `Maria & Chris`, stacked `08 · 02 · 2027`, chapter headings, and countdown digits (`tabular-nums`).
- **Ceremonial Body & Formal Names** (`--font-body`): `Baskervville` — classic book serif for invitation verses, parent lineages, venues, and guest blessings (*Ucapan*).
- **UI Chrome & Navigation** (`--font-ui`): `Hanken Grotesk Variable` — crisp sans-serif for the vertical *songket* chapter rail, event times, addresses, RSVP inputs, and buttons (`tabular-nums`).

## Layout & Signature Interaction

- **Persistent Woven Songket Spine Rail (`--rail-w`):** Fixed vertical left-edge antique-gold brocade (`44px` mobile / `68px` desktop ≥960px) holding rotated dark-maroon chapter links (`SAMPUL`, `MEMPELAI`, `ACARA`, `RSVP`) synced to scroll via `IntersectionObserver`. Replaces floating bottom icon bars.
- **Signature Interaction — Parting Candi Bentar Gate (`#sampul`):** Full-viewport embossed oxblood damask clasped by left/right transparent Candi Bentar gold foil plates framing the personalized `?to=` guest cartouche and `Buka Undangan` CTA. Activation translates both leaves outward (`950ms cubic-bezier(0.16, 1, 0.3, 1)`), unlocks scroll, and moves focus cleanly to `#sampul-dalam`. Instant under `prefers-reduced-motion: reduce`.
- **Two-Act Gianyar Arc (`#acara`):** Woven horizontal *songket* dividers frame Act I (daylight ivory, Gereja Santa Maria Ratu Rosari) and Act II (evening burgundy, Taman Prakerti Bhuana).

## Authored Raster Plates (`public/plates/`)

| File | Origin / Provenance | Role |
|---|---|---|
| `balinese-crest.png` | Extracted & alpha-matted directly from couple's physical card (`assets/Maria & Chris.pdf`) | Authentic Balinese Barong/Tedung/Penjor crest above *Mempelai* |
| `candi-bentar-left.png`, `candi-bentar-right.png` | Generated sculpted antique-gold orthographic Balinese split-gate, alpha-matted and split down center seam | Parting gate cover leaves |
| `ukiran-arch.png` | Generated symmetrical Balinese *ukiran* arch with Barong crown, twin Tedung & Penjor, alpha-matted hollow frame | Opening portrait arch in `#sampul-dalam` |
| `songket-rail-tile.png` | Generated flat antique-gold Balinese *songket* brocade, cosine-blended vertically for seamless repeat | Persistent left-edge chapter spine |
| `songket-divider-tile.png` | Rotated border crop from `songket-rail-tile.png` | Horizontal *songket* divider trims |
| `damask-tile.png` | Generated flat tone-on-tone oxblood-burgundy silk damask | Cover, *Mempelai*, and footer texture |
| `og-cover.jpg` | Composed `1200×630` card from damask tile, Balinese crest, and `couple-seated.png` | Rich WhatsApp Open Graph preview |

## Accessibility & Craft Rules

- WCAG AA contrast maintained on both dark oxblood/burgundy (`#F3E7D2` / `#D2B892`) and warm ivory (`#360E14` / `#6B3A40`).
- Zero eyebrows/kickers, zero section numbers, zero nested rounded SaaS cards, zero emoji icons (single-stroke inline SVG icons ≤24px).
- All user-supplied `?to=` names and RSVP/*Ucapan* entries rendered safely via DOM `textContent`.
- No dead controls: unrequested `ID | EN` toggle, music player, and *Amplop Digital* are intentionally omitted in v1.
