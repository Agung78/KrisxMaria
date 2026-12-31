---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: []
---

# Surface Brief: KrisxMaria Wedding Invitation (`src/pages/index.astro`)

- **Scope:** Single-page interactive digital wedding invitation (with serverless `/api/rsvp` endpoint)
- **Mode:** Experience
- **Audience:** Wedding guests of Maria Jayanti Ginting & Christopher Pelayo Harsamto (primarily mobile WhatsApp users in Indonesia/Bali, plus desktop viewers)
- **Job:** Honor guests with a bespoke digital heirloom, reveal the *Sakramen Perkawinan* and *Resepsi Pernikahan* schedule in Gianyar, Bali, provide maps and calendar saves, and collect live RSVPs and blessings (*Ucapan*).
- **Proof:** Real studio-retouched portraits, physical Candi Bentar gate-fold card motifs, Balinese crest & songket patterns from `assets/Maria & Chris.pdf`, and confirmed Gianyar venue details.
- **Constraints:** Bahasa Indonesia primary; exact verified family and event facts; no music toggle, no *Amplop Digital*, no `ID | EN` switcher in v1; free Neon Postgres tier on Vercel.
- **Approved comps:**
  - Primary north-star (opening scroll, songket rail, ukiran arch, numerals): `.impeccable/mocks/comp-2-songket-folio.png`
  - Gate-cover companion (parting Candi Bentar threshold overlay): `.impeccable/mocks/comp-1-threshold.png`
- **Open decisions:** None for v1 architecture (ready for design-doc approval and Astro build).

## Direction contract

- **THESIS:** Translates Maria & Chris's real physical Balinese burgundy-and-gold Candi Bentar gate-fold invitation into an illuminated editorial scroll — refusing generic Indonesian *undangan digital* templates with stock florals, auto-playing audio, fake timelines, or rounded SaaS cards.
- **OWN-WORLD:** Deep lacquered oxblood-burgundy embossed damask (`#2A0B10`, `#4A141C`), woven antique-gold Balinese *songket* spine rail (`#D4AE5E`, `#9E762E`), carved *ukiran* portrait arch, warm cotton ivory daylight plate (`#F6EFE1`), and monumental Didone/serif typography (**Bodoni Moda**, **Baskervville**, **Hanken Grotesk**).
- **STORY:** Guest opens their personalized `?to=` threshold, parts the golden Candi Bentar gate, encounters the couple's portrait and towering `08 · 02 · 2027` date, honors both *Keluarga Besar*, travels across Gianyar's daylight sacrament (11.00 WITA, ivory plate) and evening reception (18.00–21.00 WITA, burgundy plate), and leaves a live RSVP and blessing on the *Ucapan* wall.
- **FIRST VIEWPORT:** Edge-to-edge embossed oxblood cover clasped by the parted brushed-gold Balinese Candi Bentar gate framing the guest greeting (`Kepada Yth. [Nama Tamu]`), `Maria & Chris`, `Senin, 8 Februari 2027 · Gianyar, Bali`, and primary gold `Buka Undangan` button; opening reveals the persistent woven-gold left-edge songket chapter rail (`SAMPUL · MEMPELAI · ACARA · RSVP`), carved ukiran arch portrait, `08 · 02 · 2027` numerals, live WITA countdown, and two hairline venue jumps.
- **FORM:** Approach A — The Candi Bentar × Songket Scroll (hybrid of Comp 1 threshold + Comp 2 illuminated editorial scroll), position 1 of 3 user-reviewed approaches, `seed:1f10f16757db04a2`.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
