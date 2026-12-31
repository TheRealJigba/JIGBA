-- Additive: run before deploying the admin pages that call it.
create or replace function public.admin_beat_internals()
returns table (id uuid, rights_notes text, source_filename text)
language sql stable security definer set search_path = ''
as $$
  select b.id, b.rights_notes, b.source_filename
  from public.beats b
  where private.is_admin();
$$;
revoke execute on function public.admin_beat_internals() from public, anon;
grant execute on function public.admin_beat_internals() to authenticated;
