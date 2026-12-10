-- Fasionik 2.0 Supabase Postgres Schema
-- Run this in Supabase SQL Editor before enabling NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY.

create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  password_hash text not null,
  created_at timestamptz not null default now(),
  unique (email, role)
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  slug text not null unique,
  price integer not null check (price >= 0),
  compare_at integer,
  category text not null,
  description text not null default '',
  images jsonb not null default '[]'::jsonb,
  colors jsonb not null default '[]'::jsonb,
  sizes jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('active', 'draft')),
  sku text not null default '',
  provider text not null default 'Manual / TBD',
  provider_url text not null default '',
  stock integer not null default 0 check (stock >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  shipping_address text not null,
  payment_method text not null default 'UPI / Card',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'cod')),
  razorpay_order_id text,
  razorpay_payment_id text,
  subtotal integer not null,
  shipping_fee integer not null default 0,
  total integer not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'shipped', 'delivered')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id),
  name text not null,
  size text not null,
  color text not null,
  qty integer not null check (qty > 0),
  price integer not null,
  image text
);

create index if not exists idx_products_status on public.products(status);
create index if not exists idx_products_slug on public.products(slug);
create index if not exists idx_orders_created_at on public.orders(created_at desc);

-- Enable Row Level Security (server uses SUPABASE_SERVICE_ROLE_KEY)
alter table public.users enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create table if not exists public.categories (
  id text primary key,
  name text not null unique,
  slug text not null unique,
  image text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_sort on public.categories(sort_order asc);
alter table public.categories enable row level security;

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
