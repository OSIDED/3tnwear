-- Row Level Security on EVERY table. No table is left open.

-- ---------- Role helpers (security definer so policies can read profiles) ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role in ('admin','owner') and not disabled);
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role in ('staff','admin','owner') and not disabled);
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles
                 where id = auth.uid() and role = 'owner' and not disabled);
$$;

-- Block users from changing their own role (only an owner may change roles).
create or replace function public.protect_profile_role() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.role is distinct from old.role or new.disabled is distinct from old.disabled)
     and not public.is_owner()
     and auth.uid() is not null then  -- null uid = service role / SQL editor
    raise exception 'Only an owner can change roles';
  end if;
  return new;
end $$;
create trigger trg_profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

-- Enable RLS everywhere
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname='public'
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

-- ---------- profiles ----------
create policy "own profile read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "admin manage profiles" on public.profiles for update using (public.is_admin()) with check (public.is_admin());

-- ---------- Public content: anon reads published rows, admins write ----------
create policy "public read settings" on public.site_settings for select using (is_public or public.is_admin());
create policy "admin write settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

create policy "public read pages" on public.pages for select using (published or public.is_staff());
create policy "admin write pages" on public.pages for all using (public.is_admin()) with check (public.is_admin());

create policy "public read sections" on public.page_sections for select
  using (visible or public.is_staff());
create policy "admin write sections" on public.page_sections for all using (public.is_admin()) with check (public.is_admin());

create policy "public read nav" on public.nav_items for select using (visible or public.is_staff());
create policy "admin write nav" on public.nav_items for all using (public.is_admin()) with check (public.is_admin());

create policy "public read theme" on public.theme_settings for select using (true);
create policy "admin write theme" on public.theme_settings for all using (public.is_admin()) with check (public.is_admin());

create policy "public read anim images" on public.animation_images for select using (enabled or public.is_admin());
create policy "admin write anim images" on public.animation_images for all using (public.is_admin()) with check (public.is_admin());

create policy "public read anim settings" on public.animation_settings for select using (true);
create policy "admin write anim settings" on public.animation_settings for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Catalogue ----------
create policy "public read categories" on public.categories for select using (published or public.is_staff());
create policy "admin write categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "public read collections" on public.collections for select using (published or public.is_staff());
create policy "admin write collections" on public.collections for all using (public.is_admin()) with check (public.is_admin());

create policy "public read products" on public.products for select
  using ((published and not archived) or public.is_staff());
create policy "admin write products" on public.products for all using (public.is_admin()) with check (public.is_admin());

create policy "public read product images" on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_id and p.published and not p.archived)
  or public.is_staff());
create policy "admin write product images" on public.product_images for all using (public.is_admin()) with check (public.is_admin());

create policy "public read variants" on public.product_variants for select using (
  exists (select 1 from public.products p where p.id = product_id and p.published and not p.archived)
  or public.is_staff());
create policy "admin write variants" on public.product_variants for all using (public.is_admin()) with check (public.is_admin());

create policy "public read collection products" on public.collection_products for select using (true);
create policy "admin write collection products" on public.collection_products for all using (public.is_admin()) with check (public.is_admin());

create policy "staff read stock history" on public.stock_history for select using (public.is_staff());
create policy "admin write stock history" on public.stock_history for insert with check (public.is_admin());

-- ---------- Customer-owned data ----------
create policy "own customer read" on public.customers for select using (user_id = auth.uid() or public.is_staff());
create policy "admin write customers" on public.customers for all using (public.is_admin()) with check (public.is_admin());

create policy "own addresses" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin read addresses" on public.addresses for select using (public.is_admin());

create policy "own wishlist" on public.wishlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- Promotions and delivery ----------
-- promo_codes are NOT publicly readable: create-checkout validates them server-side.
create policy "admin promo codes" on public.promo_codes for all using (public.is_admin()) with check (public.is_admin());

create policy "public read delivery zones" on public.delivery_zones for select using (active or public.is_admin());
create policy "admin write delivery zones" on public.delivery_zones for all using (public.is_admin()) with check (public.is_admin());

-- ---------- Orders: customers READ own; staff read/update status; NO browser inserts ----------
create policy "own orders read" on public.orders for select using (user_id = auth.uid() or public.is_staff());
create policy "staff update orders" on public.orders for update using (public.is_staff()) with check (public.is_staff());
-- (no insert/delete policies: only the service role, which bypasses RLS, creates orders)

-- Stop staff from editing money/payment columns directly from the browser.
create or replace function public.protect_order_payment() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and (
       new.total is distinct from old.total or new.subtotal is distinct from old.subtotal
    or new.payment_status is distinct from old.payment_status
    or new.paystack_reference is distinct from old.paystack_reference
    or new.paid_at is distinct from old.paid_at) then
    raise exception 'Payment fields are managed by the server only';
  end if;
  return new;
end $$;
create trigger trg_orders_protect_payment before update on public.orders
  for each row execute function public.protect_order_payment();

create policy "own order items read" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())));
create policy "own order events read" on public.order_events for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())));
create policy "staff add order events" on public.order_events for insert with check (public.is_staff());

-- processed_webhook_events: RLS on, no policies = service role only.

-- ---------- Messages, reviews, audit ----------
create policy "anyone can send message" on public.contact_messages for insert with check (true);
create policy "staff read messages" on public.contact_messages for select using (public.is_staff());
create policy "admin manage messages" on public.contact_messages for update using (public.is_admin()) with check (public.is_admin());
create policy "admin delete messages" on public.contact_messages for delete using (public.is_admin());

create policy "anyone can subscribe" on public.newsletter_subscribers for insert with check (true);
create policy "admin read subscribers" on public.newsletter_subscribers for select using (public.is_admin());
create policy "admin delete subscribers" on public.newsletter_subscribers for delete using (public.is_admin());

create policy "public read approved reviews" on public.reviews for select using (approved or public.is_admin());
create policy "customers add review" on public.reviews for insert with check (user_id = auth.uid() and approved = false);
create policy "admin manage reviews" on public.reviews for update using (public.is_admin()) with check (public.is_admin());
create policy "admin delete reviews" on public.reviews for delete using (public.is_admin());

create policy "admin read audit" on public.audit_log for select using (public.is_admin());
create policy "staff write audit" on public.audit_log for insert with check (public.is_staff() and user_id = auth.uid());
-- audit_log is append-only: no update or delete policies.
