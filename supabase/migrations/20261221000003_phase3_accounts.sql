-- Phase 3: optional artist accounts. Each artist sees and changes only their own rows/files.
-- JIGBA's admin role gets no access to artists' Studio work.

create table public.studio_projects (
  id uuid primary key, -- same id as the project in the artist's browser
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (length(title) between 1 and 120),
  beat jsonb not null, -- snapshot: slug, title, line, preview/peaks urls, duration, bpm, key
  lyrics text not null default '' check (length(lyrics) <= 50000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index studio_projects_user_idx on public.studio_projects (user_id, updated_at desc);

create table public.studio_takes (
  id uuid primary key,
  project_id uuid not null references public.studio_projects (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  sample_rate integer not null check (sample_rate between 8000 and 192000),
  frames integer not null check (frames >= 0),
  start_sec real not null,
  latency_sec real not null default 0,
  nudge_ms integer not null default 0 check (nudge_ms between -2000 and 2000),
  gain real not null default 1 check (gain between 0 and 4),
  enabled boolean not null default true,
  storage_path text, -- null until the audio is uploaded
  size_bytes bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index studio_takes_project_idx on public.studio_takes (project_id);

create table public.favorites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  beat_id uuid not null references public.beats (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, beat_id)
);

alter table public.studio_projects enable row level security;
alter table public.studio_takes enable row level security;
alter table public.favorites enable row level security;

create policy "own projects" on public.studio_projects for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own takes" on public.studio_takes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.studio_projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );
create policy "own favorites" on public.favorites for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.studio_projects, public.studio_takes, public.favorites from anon;

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
create trigger studio_projects_touch before update on public.studio_projects
  for each row execute function public.touch_updated_at();
create trigger studio_takes_touch before update on public.studio_takes
  for each row execute function public.touch_updated_at();

-- Voice takes: private bucket, one folder per user: <user id>/<project id>/<take id>.wav
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio-takes', 'studio-takes', false, 52428800, array['audio/wav'])
on conflict (id) do nothing;

create policy "artists read own takes" on storage.objects for select to authenticated
  using (bucket_id = 'studio-takes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "artists delete own takes" on storage.objects for delete to authenticated
  using (bucket_id = 'studio-takes' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Upload only into your own folder, up to 200 MB of takes per artist (free plan storage is shared).
create policy "artists upload own takes" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'studio-takes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (
      select coalesce(sum((o.metadata ->> 'size')::bigint), 0)
      from storage.objects o
      where o.bucket_id = 'studio-takes' and (storage.foldername(o.name))[1] = (select auth.uid())::text
    ) < 200 * 1024 * 1024
  );

-- Delete my account: removes the auth user; projects, takes rows and favorites cascade.
-- The app deletes the artist's files from storage first (storage blocks direct SQL deletes).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in'; end if;
  if exists (select 1 from public.admins a where a.user_id = uid) then
    raise exception 'admin accounts cannot be deleted from the site';
  end if;
  delete from auth.users where id = uid;
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
