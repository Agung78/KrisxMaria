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

- **Persistent Woven Songket Spine Rail (`--rail-w`):** Fixed vertical left-edge antique-gold brocade (`44px` mobile / `68px` desktop ≥960px) holding a continuous satin-gold luminous band with rotated dark-oxblood chapter links (`SAMPUL`, `MEMPELAI`, `ACARA`, `RSVP`) tracked via native CSS scrollspy (`scroll-target-group: auto` + `:target-current`, with `IntersectionObserver` fallback) and `aria-current` synced on `scrollend`, plus a hairline scroll-progress needle driven by CSS `animation-timeline: scroll(root)` (with passive rAF fallback). Replaces floating bottom icon bars and avoids opaque label pills.
- **Signature Interaction — 3D Parting Candi Bentar Gate (`#sampul`):** Full-viewport embossed oxblood damask with tapered gold center seam, candlelit seam glow, and top diamond clasp, framed by transparent Candi Bentar gold foil leaves, recessed double-beveled portrait mat (`fetchpriority="high"`), Balinese corner-tick plaque, and filigree `?to=` guest cartouche. Supports hover/focus "crack-open" anticipation (`.is-peeking`), interactive touch/pointer drag-to-part scrubbing (`--gate-drag`), subtle fine-pointer specular foil light-catch, landscape mobile 2-column layout, and Escape-to-open. Temporary `will-change` applies only while animating or dragging. Background rail and `<main>` stay `inert` only via JS when locked (so no-JS readers see full content immediately); activation swings both leaves outward (`920ms cubic-bezier(0.16, 1, 0.3, 1)`), slides the *songket* rail in, moves focus to `#sampul-dalam`, and triggers a crisp staggered line-mask entrance for `08 · 02 · 2027` and hero content. Instant crossfade under `prefers-reduced-motion: reduce`.
- **Two-Act Gianyar Arc (`#acara`):** Woven horizontal *songket* dividers frame Act I (grain-textured daylight ivory with `color-scheme: light`, Gereja Santa Maria Ratu Rosari, rising-sun emblem) and Act II (velvet-grain evening burgundy, Taman Prakerti Bhuana, crescent emblem) bridged by a centered Balinese gold diamond seal, each with declarative `command="--copy"` `Salin Alamat` clipboard feedback (single-path fallback + VoiceOver deduped live status), disambiguated Maps, `.ics`, and Google Calendar actions.
- **Interactive Heirloom Details:** Native `<dialog closedby="any">` multi-portrait Lightbox (`PortraitLightbox.astro`) with Prev/Next controls, `ArrowLeft`/`ArrowRight`, horizontal touch swipe, `1 / 2` counter, focus return, `overscroll-behavior: contain`, and unscoped `@starting-style` + `transition-behavior: allow-discrete` entry/exit; fine-pointer-scoped foil sheen sweep on `.btn-gold` and bottom-up ink wash on outline buttons; tactile 1–5 segmented guest selector, progressive `appearance: base-select` dropdown, `field-sizing: content` wishes textarea, `:user-invalid` post-interaction validation, live `0 / 500` character counter, CSS Grid + `inert` collapse on `Tidak Hadir`, submitting spinner & loading skeletons, timeout-guarded fetch with retry action, roving-tabindex filter tabs (`Semua` / `Hadir` / `Dengan Ucapan`) with Anchor Positioning sliding underline and View Transitions, scroll-driven vertical mask fades, arrival highlight, bespoke `404.astro`, and warm-ivory `@media print` stylesheet.

## Authored Raster Plates (`public/plates/`, served AVIF-first with WebP fallback — 248KB total AVIF)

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
