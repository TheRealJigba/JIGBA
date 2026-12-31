-- Applied 2026-12-31. The internal columns are only served by admin_beat_internals().
-- Undo: grant select on public.beats to authenticated;
revoke select on public.beats from authenticated;
grant select (id, slug, title, line, description, bpm, musical_key, metadata_estimated, tags, status,
  price_display, price_usd, duration_sec, position, published_at, sold_at, created_at, updated_at)
  on public.beats to authenticated;
