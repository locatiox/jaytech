-- Run once in Supabase SQL Editor. Existing products/auth/admin setup is preserved.
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), order_number text not null unique,
 customer_id uuid not null references auth.users(id) on delete restrict,
 customer_name text not null, customer_phone text not null, customer_note text,
 fulfilment_method text not null default 'store_pickup' check(fulfilment_method='store_pickup'),
 payment_method text not null default 'cash_at_pickup' check(payment_method='cash_at_pickup'),
 payment_status text not null default 'unpaid' check(payment_status in('unpaid','paid','refunded')),
 status text not null default 'pending' check(status in('pending','confirmed','preparing','ready_for_pickup','completed','cancelled')),
 total_amount numeric(12,2) not null check(total_amount>=0), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null, product_name text not null,
 quantity integer not null check(quantity between 1 and 20), unit_price numeric(12,2) not null check(unit_price>=0), line_total numeric(12,2) not null check(line_total>=0)
);
create index if not exists orders_customer_created_idx on public.orders(customer_id,created_at desc);
create index if not exists order_items_order_idx on public.order_items(order_id);
alter table public.orders enable row level security; alter table public.order_items enable row level security;
drop policy if exists "Customers read own orders or admins read all" on public.orders;
create policy "Customers read own orders or admins read all" on public.orders for select to authenticated using(customer_id=auth.uid() or public.is_admin());
drop policy if exists "Admins update orders" on public.orders;
create policy "Admins update orders" on public.orders for update to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists "Customers read own order items or admins read all" on public.order_items;
create policy "Customers read own order items or admins read all" on public.order_items for select to authenticated using(exists(select 1 from public.orders o where o.id=order_items.order_id and o.customer_id=auth.uid()) or public.is_admin());
grant select on public.orders,public.order_items to authenticated; grant update(status,payment_status,updated_at) on public.orders to authenticated;
create or replace function public.create_customer_order(p_customer_name text,p_customer_phone text,p_customer_note text,p_items jsonb)
returns table(order_id uuid,order_number text) language plpgsql security definer set search_path=public as $$
declare v_id uuid; v_number text; v_total numeric(12,2):=0; v_item jsonb; v_product public.products%rowtype; v_qty integer;
begin
 if auth.uid() is null then raise exception 'Sign in before placing an order.'; end if;
 if length(trim(coalesce(p_customer_name,'')))<2 then raise exception 'Enter your full name.'; end if;
 if length(regexp_replace(coalesce(p_customer_phone,''),'\D','','g'))<8 then raise exception 'Enter a valid phone number.'; end if;
 if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)=0 then raise exception 'Your bag is empty.'; end if;
 if jsonb_array_length(p_items)>30 then raise exception 'Too many different products in one order.'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer; if v_qty<1 or v_qty>20 then raise exception 'Quantity must be between 1 and 20.'; end if;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid and available=true;
  if not found then raise exception 'A selected product is unavailable. Refresh your bag.'; end if;
  v_total:=v_total+(v_product.price*v_qty);
 end loop;
 v_number:='NRK-'||to_char(now() at time zone 'Africa/Nairobi','YYYYMMDD')||'-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
 insert into public.orders(customer_id,order_number,customer_name,customer_phone,customer_note,total_amount) values(auth.uid(),v_number,trim(p_customer_name),trim(p_customer_phone),nullif(trim(coalesce(p_customer_note,'')),''),v_total) returning id into v_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer; select * into v_product from public.products where id=(v_item->>'product_id')::uuid and available=true;
  insert into public.order_items(order_id,product_id,product_name,quantity,unit_price,line_total) values(v_id,v_product.id,v_product.name,v_qty,v_product.price,v_product.price*v_qty);
 end loop;
 return query select v_id,v_number;
end; $$;
revoke all on function public.create_customer_order(text,text,text,jsonb) from public;
grant execute on function public.create_customer_order(text,text,text,jsonb) to authenticated;
create or replace function public.set_order_updated_at() returns trigger language plpgsql set search_path=public as $$ begin new.updated_at=now(); return new; end; $$;
drop trigger if exists orders_updated_at on public.orders;
create trigger orders_updated_at before update on public.orders for each row execute function public.set_order_updated_at();
