-- The quota subquery read storage.objects inside a policy on storage.objects (infinite recursion).
-- Compute the usage in a definer function instead, outside the exposed API schema.
create or replace function private.studio_takes_usage() returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((o.metadata ->> 'size')::bigint), 0)
  from storage.objects o
  where o.bucket_id = 'studio-takes'
    and (storage.foldername(o.name))[1] = (select auth.uid())::text
$$;
revoke execute on function private.studio_takes_usage() from public, anon;
grant execute on function private.studio_takes_usage() to authenticated;

drop policy if exists "artists upload own takes" on storage.objects;
create policy "artists upload own takes" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'studio-takes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.studio_takes_usage() < 200 * 1024 * 1024
  );
-- Uploads use upsert, which needs an update policy when the file already exists.
create policy "artists replace own takes" on storage.objects for update to authenticated
  using (bucket_id = 'studio-takes' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'studio-takes' and (storage.foldername(name))[1] = (select auth.uid())::text);
