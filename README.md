# JIGBA

Official site, beat catalog and creative studio for JIGBA, an independent hip-hop production brand.
Public UI is in English. Internal docs are in Spanish.

**Status: Phase 0 prototype.** All catalog content and audio are synthesized placeholders, labelled
"Sample data" in the UI. They are not JIGBA productions.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
```

## What is in Phase 0

- Global player mounted in the root layout: keeps playing across page navigation; play/pause, seek on
  the waveform (mouse, touch, arrow keys) and volume.
- Waveforms drawn from precomputed peaks (`public/sample-audio/*.peaks.json`), so the audio file is not
  downloaded just to draw them.
- Catalog with search, style, BPM range and availability filters (`/beats`, `/beats?style=...`).
- Beat page with confirmed metadata only (empty fields are hidden), sold state and similar beats.
- `/design`: approved direction A "Late Session" next to alternative B "Tape Label".

Not built yet (by design, see roadmap): inquiries, admin, Creative Studio, accounts, checkout.

## Structure

```
src/app/                 routes (App Router)
src/components/player/   PlayerProvider, PlayerBar, PlayButton, Waveform
src/components/          BeatCard, Catalog, header, sample banner
src/lib/sample-catalog   SAMPLE DATA, replaced by the database in Phase 1
public/sample-audio/     synthesized placeholder previews + peaks
docs/decisions.md        decision log
```

## Plan

Product architecture, stack, roadmap and costs: see the planning doc shared in the project, and
`docs/decisions.md`.
