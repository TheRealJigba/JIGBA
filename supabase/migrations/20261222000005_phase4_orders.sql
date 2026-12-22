-- Phase 4 (part 1): orders with manual payment confirmation and private delivery links.
create type public.payment_method as enum ('western_union', 'zelle', 'paypal', 'other');
create type public.order_status as enum ('pending', 'paid', 'cancelled');

create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number integer not null unique default nextval('public.order_number_seq'),
  beat_id uuid not null references public.beats (id),
  inquiry_id uuid references public.inquiries (id) on delete set null,
  buyer_name text not null check (length(buyer_name) between 1 and 120),
  buyer_contact text not null check (length(buyer_contact) between 3 and 200),
  price_usd numeric(8, 2) not null check (price_usd >= 0),
  payment_method public.payment_method,
  payment_reference text check (length(payment_reference) <= 200), -- internal: transfer/MTCN id
  status public.order_status not null default 'pending',
  internal_notes text,
  -- Private delivery: the token is the only key to /d/<token>; links are signed URLs made by the admin.
  delivery_token text unique default encode(extensions.gen_random_bytes(16), 'hex'),
  delivery_files jsonb not null default '[]',
  delivery_expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter sequence public.order_number_seq owned by public.orders.number;
-- A beat can only be sold once.
create unique index orders_one_paid_per_beat on public.orders (beat_id) where status = 'paid';

alter table public.orders enable row level security;
create policy "admins manage orders" on public.orders for all to authenticated
  using (private.is_admin()) with check (private.is_admin());
revoke all on public.orders from anon;

create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

-- Buyer's view of their own order, by token only. Returns nothing unless paid and not expired.
create or replace function public.get_delivery(p_token text)
returns table (
  number integer,
  buyer_name text,
  beat_title text,
  beat_slug text,
  price_usd numeric,
  payment_method public.payment_method,
  paid_at timestamptz,
  delivery_expires_at timestamptz,
  files jsonb
)
language sql stable security definer set search_path = '' as $$
  select o.number, o.buyer_name, b.title, b.slug, o.price_usd, o.payment_method, o.paid_at,
         o.delivery_expires_at,
         case when o.delivery_expires_at > now() then o.delivery_files else '[]'::jsonb end
  from public.orders o join public.beats b on b.id = o.beat_id
  where o.delivery_token = p_token and o.status = 'paid' and p_token ~ '^[0-9a-f]{32}$'
$$;
revoke execute on function public.get_delivery(text) from public;
grant execute on function public.get_delivery(text) to anon, authenticated;
