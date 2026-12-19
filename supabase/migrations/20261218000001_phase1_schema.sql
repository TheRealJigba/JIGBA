-- JIGBA Phase 1 schema: catalog, private files, collections, inquiries, admin.
-- Rules: masters never public; status "sold" only by an admin; inquiries never readable by the public.

create extension if not exists pgcrypto with schema extensions;

-- ---------- Admins ----------
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create policy "admins read admins" on public.admins for select using (public.is_admin());

-- ---------- Beats ----------
create type public.beat_line as enum ('luxury-west-coast', 'soulful-drumless');
create type public.beat_status as enum ('draft', 'available', 'sold', 'unlisted');
create type public.price_display as enum ('inquire', 'from', 'fixed');

create table public.beats (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(title) between 1 and 120),
  line public.beat_line not null,
  description text check (length(description) <= 2000),
  bpm smallint check (bpm between 40 and 220),
  musical_key text check (length(musical_key) <= 20),
  metadata_estimated boolean not null default false, -- true while BPM/key are auto-detected
  tags text[] not null default '{}',
  status public.beat_status not null default 'draft',
  price_display public.price_display not null default 'inquire',
  price_usd numeric(8, 2) check (price_usd >= 0),
  contains_third_party_material boolean, -- null = not declared yet
  rights_notes text, -- internal only (see column grants below)
  duration_sec numeric(7, 1),
  position integer not null default 0,
  published_at timestamptz,
  sold_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index beats_status_idx on public.beats (status, position);

alter table public.beats enable row level security;
create policy "public reads listed beats" on public.beats for select
  using (status in ('available', 'sold') or public.is_admin());
create policy "admins write beats" on public.beats for all
  using (public.is_admin()) with check (public.is_admin());

-- Internal columns are not readable by anonymous visitors.
revoke select on public.beats from anon;
grant select (id, slug, title, line, description, bpm, musical_key, metadata_estimated, tags, status,
              price_display, price_usd, duration_sec, position, published_at, sold_at)
  on public.beats to anon;

-- ---------- Beat files ----------
create type public.asset_kind as enum ('preview', 'peaks', 'artwork', 'master_wav', 'stems_zip', 'midi', 'other');

create table public.beat_assets (
  id uuid primary key default gen_random_uuid(),
  beat_id uuid not null references public.beats (id) on delete cascade,
  kind public.asset_kind not null,
  bucket text not null check (bucket in ('public-media', 'private-masters')),
  path text not null,
  size_bytes bigint,
  created_at timestamptz not null default now(),
  unique (bucket, path),
  -- masters, stems and MIDI can only live in the private bucket
  check (kind in ('preview', 'peaks', 'artwork') or bucket = 'private-masters')
);
alter table public.beat_assets enable row level security;
create policy "public reads public assets of listed beats" on public.beat_assets for select
  using (
    public.is_admin()
    or (bucket = 'public-media' and exists (
      select 1 from public.beats b where b.id = beat_id and b.status in ('available', 'sold')))
  );
create policy "admins write assets" on public.beat_assets for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------- Collections ----------
create table public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title text not null check (length(title) between 1 and 120),
  visibility text not null default 'private_link' check (visibility in ('public', 'private_link')),
  share_token text unique default encode(extensions.gen_random_bytes(12), 'hex'),
  expires_at timestamptz,
  internal_note text, -- who it was made for; never shown publicly
  created_at timestamptz not null default now()
);
create table public.collection_beats (
  collection_id uuid not null references public.collections (id) on delete cascade,
  beat_id uuid not null references public.beats (id) on delete cascade,
  position integer not null default 0,
  primary key (collection_id, beat_id)
);
alter table public.collections enable row level security;
alter table public.collection_beats enable row level security;
create policy "public reads public collections" on public.collections for select
  using (visibility = 'public' or public.is_admin());
create policy "admins write collections" on public.collections for all
  using (public.is_admin()) with check (public.is_admin());
create policy "public reads public collection items" on public.collection_beats for select
  using (public.is_admin() or exists (
    select 1 from public.collections c where c.id = collection_id and c.visibility = 'public'));
create policy "admins write collection items" on public.collection_beats for all
  using (public.is_admin()) with check (public.is_admin());
revoke select on public.collections from anon;
grant select (id, slug, title, visibility, expires_at, created_at) on public.collections to anon;

-- Private links: the token is the only way in, and only beats still listed are returned.
create or replace function public.get_shared_collection(p_token text)
returns table (collection_id uuid, title text, beat_id uuid, beat_slug text, item_position integer)
language sql stable security definer set search_path = public as $$
  select c.id, c.title, b.id, b.slug, cb.position
  from public.collections c
  join public.collection_beats cb on cb.collection_id = c.id
  join public.beats b on b.id = cb.beat_id and b.status in ('available', 'sold')
  where c.share_token = p_token
    and c.visibility = 'private_link'
    and (c.expires_at is null or c.expires_at > now())
  order by cb.position;
$$;
grant execute on function public.get_shared_collection(text) to anon, authenticated;

-- ---------- Inquiries ----------
create type public.inquiry_status as enum ('new', 'replied', 'quoted', 'won', 'lost');

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  beat_ids uuid[] not null default '{}',
  collection_id uuid references public.collections (id) on delete set null,
  artist_name text not null check (length(artist_name) between 1 and 120),
  contact text not null check (length(contact) between 3 and 200), -- email or Instagram handle
  message text check (length(message) <= 4000),
  status public.inquiry_status not null default 'new',
  internal_notes text,
  created_at timestamptz not null default now()
);
alter table public.inquiries enable row level security;
-- Anyone can send an inquiry; nobody but the admin can read them.
create policy "anyone inserts inquiries" on public.inquiries for insert with check (status = 'new' and internal_notes is null);
create policy "admins manage inquiries" on public.inquiries for all
  using (public.is_admin()) with check (public.is_admin());

-- ---------- Audit log ----------
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid default auth.uid(),
  entity text not null,
  entity_id uuid,
  action text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);
alter table public.audit_log enable row level security;
create policy "admins read audit" on public.audit_log for select using (public.is_admin());

create or replace function public.beats_touch()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.status = 'available' and new.published_at is null then new.published_at := now(); end if;
  if new.status = 'sold' and (tg_op = 'INSERT' or old.status is distinct from 'sold') then new.sold_at := now(); end if;
  if tg_op = 'UPDATE' and old.status is distinct from new.status then
    insert into public.audit_log (entity, entity_id, action, detail)
    values ('beat', new.id, 'status', jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  return new;
end $$;
create trigger beats_touch before insert or update on public.beats
  for each row execute function public.beats_touch();

-- ---------- Storage ----------
insert into storage.buckets (id, name, public) values ('public-media', 'public-media', true) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('private-masters', 'private-masters', false) on conflict do nothing;

create policy "admins write public media" on storage.objects for all
  using (bucket_id = 'public-media' and public.is_admin())
  with check (bucket_id = 'public-media' and public.is_admin());
create policy "admins manage masters" on storage.objects for all
  using (bucket_id = 'private-masters' and public.is_admin())
  with check (bucket_id = 'private-masters' and public.is_admin());
