-- Server-side helpers, rate limiting, order processing, scheduled cleanup, realtime, extra content.

-- ---------- Rate limiting (used by Edge Functions, keys are hashed IPs) ----------
create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count int not null default 0
);
alter table public.rate_limits enable row level security;  -- no policies: service role only

create or replace function public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
returns boolean language plpgsql security definer set search_path = public as $$
declare r public.rate_limits;
begin
  insert into public.rate_limits as t (key, window_start, count) values (p_key, now(), 1)
  on conflict (key) do update set
    window_start = case when t.window_start < now() - make_interval(secs => p_window_seconds) then now() else t.window_start end,
    count        = case when t.window_start < now() - make_interval(secs => p_window_seconds) then 1 else t.count + 1 end
  returning * into r;
  return r.count <= p_max;
end $$;

-- ---------- Public forms are now written only by the public-forms Edge Function ----------
drop policy if exists "anyone can send message" on public.contact_messages;
drop policy if exists "anyone can subscribe" on public.newsletter_subscribers;

-- ---------- Atomic, idempotent payment processing ----------
-- Called with the service role by paystack-webhook and verify-payment.
-- One transaction: validate amount+currency, record event id (replay protection),
-- mark paid, decrement stock, count promo use, write order_events.
create or replace function public.process_paid_order(p_reference text, p_event_id text, p_amount bigint, p_currency text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  it record;
  inserted int;
begin
  select * into o from public.orders where paystack_reference = p_reference for update;
  if not found then return jsonb_build_object('result', 'not_found'); end if;

  -- The paid amount and currency must equal what the server stored.
  if round(o.total * 100)::bigint <> p_amount or upper(o.currency) <> upper(p_currency) then
    return jsonb_build_object('result', 'mismatch', 'order_id', o.id);
  end if;

  if o.payment_status = 'paid' then
    return jsonb_build_object('result', 'already_paid', 'order_id', o.id, 'order_number', o.order_number, 'total', o.total);
  end if;

  insert into public.processed_webhook_events (event_id, event_type) values (p_event_id, 'charge.success')
  on conflict (event_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then
    return jsonb_build_object('result', 'duplicate', 'order_id', o.id);
  end if;

  update public.orders set status = 'paid', payment_status = 'paid', paid_at = now() where id = o.id;

  for it in select variant_id, quantity from public.order_items where order_id = o.id and variant_id is not null loop
    update public.product_variants set stock = greatest(stock - it.quantity, 0) where id = it.variant_id;
    insert into public.stock_history (variant_id, change, reason) values (it.variant_id, -it.quantity, 'Order ' || o.order_number);
  end loop;

  if o.promo_code is not null then
    update public.promo_codes set used_count = used_count + 1 where code = o.promo_code;
  end if;

  insert into public.order_events (order_id, status, note, admin_name) values (o.id, 'paid', 'Payment confirmed', 'system');
  return jsonb_build_object('result', 'paid', 'order_id', o.id, 'order_number', o.order_number, 'total', o.total);
end $$;

revoke all on function public.process_paid_order(text, text, bigint, text) from public, anon, authenticated;
revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.process_paid_order(text, text, bigint, text) to service_role;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

-- ---------- Cancel unpaid orders after 24 hours ----------
-- Stock is only deducted when payment succeeds, so nothing is reserved and nothing needs releasing.
create or replace function public.cancel_unpaid_orders() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with c as (
    update public.orders set status = 'cancelled', payment_status = 'failed'
    where status = 'pending' and payment_status = 'pending' and created_at < now() - interval '24 hours'
    returning id)
  insert into public.order_events (order_id, status, note, admin_name)
  select id, 'cancelled', 'Unpaid after 24 hours', 'system' from c;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.cancel_unpaid_orders() from public, anon, authenticated;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('3tn-cancel-unpaid', '*/30 * * * *', 'select public.cancel_unpaid_orders()');
exception when others then
  raise notice 'pg_cron is not available. Schedule public.cancel_unpaid_orders() manually (README).';
end $$;

-- ---------- Realtime: admin edits show on the live site immediately ----------
do $$
declare t text;
begin
  foreach t in array array['products','product_images','product_variants','collection_products','categories','collections',
    'pages','page_sections','site_settings','nav_items','theme_settings','animation_images','animation_settings','delivery_zones','reviews']
  loop
    begin execute format('alter publication supabase_realtime add table public.%I', t);
    exception when others then null; end;
  end loop;
end $$;

-- ---------- Animation defaults (matches src/components/animation/LivingBackground.jsx) ----------
update public.animation_settings set settings = '{
  "loop": true, "scenes": ["scatter","strip","ring"], "secondsPerScene": 8, "transitionSeconds": 2.4,
  "speed": 1, "cardWidth": 160, "cardRadius": 24, "rotation": 12, "maxCardsDesktop": 24, "maxCardsMobile": 10,
  "home":  {"opacityScale": 1,   "speedScale": 1,   "overlayColor": "--white", "overlayOpacity": 0.55, "blur": 0},
  "inner": {"opacityScale": 0.7, "speedScale": 0.5, "overlayColor": "--white", "overlayOpacity": 0.85, "blur": 4}
}';

-- ---------- Placeholder product photos (gradient SVG data URIs; replace in admin) ----------
insert into public.product_images (product_id, image_url, alt, sort_order)
select p.id,
  'data:image/svg+xml;utf8,<svg xmlns=''http://www.w3.org/2000/svg'' viewBox=''0 0 600 800''><defs><linearGradient id=''g'' x1=''0'' y1=''0'' x2=''1'' y2=''1''><stop offset=''0'' stop-color=''' || c.a || '''/><stop offset=''1'' stop-color=''' || c.b || '''/></linearGradient></defs><rect width=''600'' height=''800'' fill=''url(%23g)''/><circle cx=''300'' cy=''340'' r=''120'' fill=''none'' stroke=''%23F4D21C'' stroke-width=''3'' opacity=''.7''/></svg>',
  p.name, 0
from (select pr.*, row_number() over (order by pr.sku) rn from public.products pr) p
join (values (1,'%232A5FE4','%2311183B'), (2,'%2311183B','%23192350'), (3,'%23192350','%232A5FE4'), (4,'%23050D2D','%232A5FE4')) c(n, a, b)
  on c.n = ((p.rn - 1) % 4) + 1
where not exists (select 1 from public.product_images i where i.product_id = p.id);

-- ---------- More pages and navigation ----------
insert into public.pages (slug, title, seo_title, seo_description) values
  ('lookbook','Lookbook','Lookbook | 3TN','Campaign imagery from 3TN.'),
  ('faq','FAQ','FAQ | 3TN','Answers to common questions.'),
  ('shipping-returns','Shipping & Returns','Shipping & Returns | 3TN','Delivery times, fees and returns.'),
  ('privacy','Privacy Policy','Privacy Policy | 3TN','How 3TN handles your data.'),
  ('terms','Terms','Terms | 3TN','Terms of sale.')
on conflict (slug) do nothing;

insert into public.page_sections (page_id, section_type, sort_order, content)
select p.id, s.t, 1, s.c::jsonb from public.pages p
join (values
  ('lookbook','text_block','{"tone":"light","eyebrow":"Campaigns","title":"Lookbook","body":"Add campaign photos from Website Editor, section type Lookbook or Image gallery."}'),
  ('faq','rich_text','{"tone":"light","eyebrow":"Help","title":"Frequently asked questions","html":"<h3>How long does delivery take?</h3><p>Within Kumasi, 1 to 2 working days. Other regions, 3 to 5 working days.</p><h3>Can I pay with Mobile Money?</h3><p>Yes. We accept MTN, Telecel and AirtelTigo Mobile Money, and cards, through Paystack.</p><h3>Can I return an item?</h3><p>Yes, within 7 days if unworn and in original condition.</p>"}'),
  ('shipping-returns','rich_text','{"tone":"light","eyebrow":"Policies","title":"Shipping and returns","html":"<p>We deliver across Ghana. Fees depend on your region and are shown at checkout. Pickup is available in Kumasi.</p><p>Returns are accepted within 7 days of delivery for unworn items in original packaging.</p>"}'),
  ('privacy','rich_text','{"tone":"light","eyebrow":"Legal","title":"Privacy policy","html":"<p>We collect only what we need to fulfil your order and improve the site: name, contact details, delivery address and order history. Card details are handled by Paystack and never touch our servers. We use analytics cookies only with your consent. You can request deletion of your account and data at any time from your account page or by contacting us.</p>"}'),
  ('terms','rich_text','{"tone":"light","eyebrow":"Legal","title":"Terms of sale","html":"<p>Prices are in Ghana cedi (GHS). An order is confirmed once payment succeeds. We may cancel unpaid orders after 24 hours. Edit these terms from the Website Editor.</p>"}')
) as s(slug, t, c) on s.slug = p.slug
where not exists (select 1 from public.page_sections ps where ps.page_id = p.id);

insert into public.nav_items (area, label, href, sort_order) values
  ('header','Collections','/collections',2), ('header','Lookbook','/lookbook',3);
update public.nav_items set sort_order = 4 where label = 'Our Story' and area = 'header';
update public.nav_items set sort_order = 5 where label = 'Contact' and area = 'header';
