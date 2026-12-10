-- FASIONIK® Phase 1 Migration: Security, Idempotent Orders, Payments & Atomic Inventory
-- Safe, non-destructive, idempotent migration. Do not run destructive drops.

alter table public.orders
  add column if not exists idempotency_key text;

create unique index if not exists idx_orders_idempotency_key
  on public.orders(idempotency_key)
  where idempotency_key is not null;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete restrict,
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_event_id text unique,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null check (status in ('pending', 'paid', 'failed', 'cod')),
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_order_id on public.payments(order_id);
alter table public.payments enable row level security;

-- Atomic inventory reservation / decrement inside a single transaction
create or replace function public.commit_order_inventory(p_order_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  rec record;
  current_stock integer;
begin
  for rec in
    select product_id, sum(qty)::integer as total_qty
    from public.order_items
    where order_id = p_order_id
    group by product_id
    order by product_id
  loop
    select stock into current_stock
    from public.products
    where id = rec.product_id and status = 'active'
    for update;

    if not found then
      raise exception 'Product % is unavailable.', rec.product_id;
    end if;

    if current_stock < rec.total_qty then
      raise exception 'Insufficient stock for product % (available: %, requested: %).',
        rec.product_id, current_stock, rec.total_qty;
    end if;

    update public.products
    set stock = stock - rec.total_qty
    where id = rec.product_id;
  end loop;
end;
$$;

-- Strengthen RLS: lock down private tables to service_role only; allow public read on active catalog
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products"
  on public.products for select
  to anon, authenticated
  using (status = 'active');

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories"
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read site_settings" on public.site_settings;
create policy "Public read site_settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);
