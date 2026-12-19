-- Trigger function: never callable through the API.
revoke execute on function public.beats_touch() from public, anon, authenticated;

-- is_admin() is used inside RLS policies but should not be an API endpoint:
-- move it to a schema the Data API does not expose.
create schema if not exists private;
grant usage on schema private to anon, authenticated;
alter function public.is_admin() set schema private;
grant execute on function private.is_admin() to anon, authenticated;
-- get_shared_collection stays public on purpose: the share token is the only key.
