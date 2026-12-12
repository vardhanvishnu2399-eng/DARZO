-- DARZO Initial PostgreSQL Schema & Row Level Security
-- Safe to run in Supabase SQL Editor or via `supabase db push`

create extension if not exists "pgcrypto";

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  phone text not null default '',
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. ADDRESSES
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  label text not null default 'Home' check (label in ('Home', 'Work', 'Other')),
  recipient_name text not null,
  phone text not null,
  line1 text not null,
  landmark text,
  area text not null default '',
  city text not null,
  pincode text not null,
  lat double precision,
  lng double precision,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. CATEGORIES
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  artwork text not null default 'milk',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 4. PRODUCTS
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  name text not null,
  slug text not null unique,
  short_tag text not null default '',
  description text not null default '',
  origin_note text not null default '',
  shelf_life text not null default '',
  artwork text not null default 'milk',
  image_url text,
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  is_organic boolean not null default false,
  is_archived boolean not null default false,
  rating numeric(2,1) not null default 4.8,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. PRODUCT VARIANTS
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  label text not null,
  weight_grams integer not null check (weight_grams > 0),
  price integer not null check (price >= 0),
  mrp integer not null check (mrp >= 0),
  stock integer not null default 0 check (stock >= 0),
  sku text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. CARTS & CART ITEMS
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

-- 7. COUPONS
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text not null default '',
  discount_type text not null check (discount_type in ('flat', 'percent')),
  discount_value integer not null check (discount_value > 0),
  min_order_amount integer not null default 0,
  max_discount_amount integer,
  is_active boolean not null default true,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

-- 8. DELIVERY SETTINGS (singleton configuration table)
create table if not exists public.delivery_settings (
  id integer primary key default 1 check (id = 1),
  base_delivery_fee integer not null default 29,
  free_delivery_threshold integer not null default 299,
  min_order_amount integer not null default 99,
  serviceable_pincodes text[] not null default array['517501','517502','517503','517507','560001'],
  delivery_slots text[] not null default array[
    'Express (25–35 mins)',
    'Morning Fresh (6:00 AM – 8:00 AM)',
    'Midday Slot (11:00 AM – 1:00 PM)',
    'Evening Batch (5:00 PM – 7:30 PM)'
  ],
  estimated_minutes integer not null default 28,
  updated_at timestamptz not null default now()
);

-- 9. ORDERS & ORDER ITEMS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references public.profiles (id) on delete restrict,
  customer_name text not null,
  customer_phone text not null,
  status text not null default 'placed' check (
    status in ('placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'cancelled')
  ),
  payment_method text not null check (payment_method in ('razorpay', 'cod')),
  payment_status text not null default 'pending' check (
    payment_status in ('pending', 'paid', 'failed', 'refunded')
  ),
  subtotal integer not null check (subtotal >= 0),
  delivery_fee integer not null check (delivery_fee >= 0),
  discount_amount integer not null default 0 check (discount_amount >= 0),
  total_amount integer not null check (total_amount >= 0),
  coupon_code text,
  delivery_slot text not null,
  delivery_instructions text,
  address_snapshot jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete restrict,
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  product_name text not null,
  variant_label text not null,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total integer not null check (line_total >= 0)
);

-- 10. PAYMENTS
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null,
  provider_order_id text,
  provider_payment_id text unique,
  amount integer not null check (amount >= 0),
  currency text not null default 'INR',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  raw_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. WISHLISTS
create table if not exists public.wishlists (
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- HELPER FUNCTION FOR ADMIN CHECK
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- AUTO-UPDATE TIMESTAMPS
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
for each row execute function public.touch_updated_at();

drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated before update on public.products
for each row execute function public.touch_updated_at();

drop trigger if exists trg_variants_updated on public.product_variants;
create trigger trg_variants_updated before update on public.product_variants
for each row execute function public.touch_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders
for each row execute function public.touch_updated_at();

-- AUTO-CREATE PROFILE ON SIGNUP
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    'customer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ENABLE RLS ON ALL TABLES
alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.coupons enable row level security;
alter table public.delivery_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.wishlists enable row level security;

-- RLS POLICIES
-- Profiles: users read/update own profile; admins read all
create policy "profiles_select_own_or_admin" on public.profiles
for select using (auth.uid() = id or public.is_admin());

create policy "profiles_update_own" on public.profiles
for update using (auth.uid() = id)
with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- Addresses: strictly own records
create policy "addresses_own_all" on public.addresses
for all using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Catalog: public read active items; admin write
create policy "categories_public_read" on public.categories
for select using (is_active = true or public.is_admin());

create policy "categories_admin_write" on public.categories
for all using (public.is_admin()) with check (public.is_admin());

create policy "products_public_read" on public.products
for select using (is_archived = false or public.is_admin());

create policy "products_admin_write" on public.products
for all using (public.is_admin()) with check (public.is_admin());

create policy "variants_public_read" on public.product_variants
for select using (is_active = true or public.is_admin());

create policy "variants_admin_write" on public.product_variants
for all using (public.is_admin()) with check (public.is_admin());

-- Carts & Cart items: strictly own cart
create policy "carts_own_all" on public.carts
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "cart_items_own_all" on public.cart_items
for all using (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
)
with check (
  exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
);

-- Coupons & Delivery settings: public read active; admin write
create policy "coupons_public_read" on public.coupons
for select using (is_active = true or public.is_admin());

create policy "coupons_admin_write" on public.coupons
for all using (public.is_admin()) with check (public.is_admin());

create policy "delivery_settings_public_read" on public.delivery_settings
for select using (true);

create policy "delivery_settings_admin_write" on public.delivery_settings
for all using (public.is_admin()) with check (public.is_admin());

-- Orders & Order items: customer reads own; orders created via server API; admin reads/updates all
create policy "orders_select_own_or_admin" on public.orders
for select using (auth.uid() = user_id or public.is_admin());

create policy "orders_admin_update" on public.orders
for update using (public.is_admin()) with check (public.is_admin());

create policy "order_items_select_own_or_admin" on public.order_items
for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  )
);

-- Payments: customer reads own order payments; admin manages all
create policy "payments_select_own_or_admin" on public.payments
for select using (
  exists (
    select 1 from public.orders o
    where o.id = order_id and (o.user_id = auth.uid() or public.is_admin())
  )
);

-- Wishlists: strictly own records
create policy "wishlists_own_all" on public.wishlists
for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- DEFAULT SEED SETTINGS & COUPONS
insert into public.delivery_settings (id) values (1) on conflict (id) do nothing;

insert into public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount)
values
  ('FRESH50', 'Flat ₹50 off on fresh dairy orders above ₹299', 'flat', 50, 299, 50),
  ('DARZO15', '15% off (up to ₹120) on orders above ₹499', 'percent', 15, 499, 120)
on conflict (code) do nothing;

-- STORAGE BUCKET FOR PRODUCT IMAGES
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "product_images_public_read" on storage.objects
for select using (bucket_id = 'product-images');

create policy "product_images_admin_upload" on storage.objects
for insert with check (bucket_id = 'product-images' and public.is_admin());
