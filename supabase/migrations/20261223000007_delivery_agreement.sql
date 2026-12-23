-- Agreement text shown on the private delivery page. The text itself is entered in the
-- database (it holds the producer's legal details) and is never committed to this public repo.
create table public.legal_documents (
  key text primary key check (key in ('exclusive_en', 'exclusive_es')),
  body text not null check (length(body) <= 50000),
  updated_at timestamptz not null default now()
);
alter table public.legal_documents enable row level security;
create policy "admins manage legal documents" on public.legal_documents for all
  using (private.is_admin()) with check (private.is_admin());
revoke all on public.legal_documents from anon;

-- The agreement, only for the holder of a paid order's delivery token.
create or replace function public.get_delivery_agreement(p_token text)
returns table (key text, body text)
language sql stable security definer set search_path = '' as $$
  select d.key, d.body
  from public.legal_documents d
  where p_token ~ '^[0-9a-f]{32}$'
    and exists (select 1 from public.orders o where o.delivery_token = p_token and o.status = 'paid')
$$;
revoke execute on function public.get_delivery_agreement(text) from public;
grant execute on function public.get_delivery_agreement(text) to anon, authenticated;
