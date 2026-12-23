# JIGBA

Official site, beat catalog and creative studio for JIGBA, an independent hip-hop production brand.
Public UI is in English. Internal docs are in Spanish.

**Status: live at https://jigba.vercel.app, hidden from search engines until launch.** The catalog
holds JIGBA's own beats and comes from Supabase.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm run lint
```

## What is in it

- Home, catalog (`/beats`) and one page per beat, tinted with the colors of its cover.
- Global player in the root layout: keeps playing across pages, has previous / next and goes on to
  the next beat in the list. Waveforms are drawn from precomputed peaks.
- "Lock it in" inquiries, private collections (`/s/<token>`) and paid deliveries (`/d/<token>`).
- Creative Studio (`/studio`): write and record over a beat in the browser, no account needed.
- Optional accounts by email link, and the admin (`/admin`).

## Structure

```
src/app/                 routes (App Router)
src/components/          BeatCard, Catalog, CoverImage, header, footer
src/components/player/   PlayerProvider, PlayerBar, PlayButton, Waveform
src/lib/covers.ts        cover file and colors of each beat
src/lib/site.ts          site address and public contact
public/beat-covers/           default covers; one uploaded in Admin > Beats > Files wins
supabase/migrations/     database schema
docs/decisions.md        decision log
```

## Plan

Product architecture, stack, roadmap and costs: see the planning doc shared in the project, and
`docs/decisions.md`.
