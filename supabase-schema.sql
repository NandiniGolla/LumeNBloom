-- Run this in the Supabase SQL Editor before starting the storefront.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_paise integer not null check (amount_paise > 0),
  currency text not null default 'INR',
  items jsonb not null,
  delivery jsonb not null,
  status text not null default 'pending',
  razorpay_order_id text not null unique,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;
grant select on public.orders to authenticated;
grant all on public.orders to service_role;

drop policy if exists "Customers can read their own orders" on public.orders;
create policy "Customers can read their own orders"
  on public.orders for select to authenticated
  using (auth.uid() = user_id);

-- Writes are made only by the storefront server using its service-role key.
