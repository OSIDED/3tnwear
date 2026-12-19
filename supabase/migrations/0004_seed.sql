-- Sample data the admin can replace. Run after 0001-0003.

insert into public.theme_settings (token, value) values
  ('--brand-blue','#2A5FE4'), ('--brand-gold','#F4D21C'),
  ('--navy-800','#11183B'), ('--navy-700','#192350'), ('--navy-900','#050D2D'),
  ('--white','#FFFFFF'), ('--offwhite','#F8F8F8'), ('--muted','#B8B8C8'),
  ('--radius-card','24px'), ('--font-display','Poppins'), ('--font-body','Poppins')
on conflict (token) do nothing;

insert into public.site_settings (key, value, is_public) values
  ('brand',        '{"name":"3TN","tagline":"Quiet luxury, cut in Ghana."}', true),
  ('announcement', '{"enabled":true,"text":"Free delivery in Kumasi on orders over GHS 500"}', true),
  ('contact',      '{"whatsapp":"","email":"","address":"Kumasi, Ghana"}', true),
  ('social',       '{"instagram":"","tiktok":"","x":""}', true),
  ('analytics',    '{"ga_id":"","meta_pixel_id":""}', true),
  ('maintenance',  '{"enabled":false}', true),
  ('owner_email',  '{"value":""}', false)   -- private: only admins can read
on conflict (key) do nothing;

insert into public.animation_settings (settings) values ('{
  "loop": true,
  "scenes": ["scatter","strip","ring"],
  "secondsPerScene": 8,
  "speed": 1,
  "cardWidth": 160,
  "cardRadius": 24,
  "rotation": 12,
  "maxCardsDesktop": 24,
  "maxCardsMobile": 10,
  "overlay": {
    "home":  {"color":"--white","opacity":0.55,"blur":0},
    "inner": {"color":"--white","opacity":0.85,"blur":4}
  }
}');

insert into public.categories (name, slug, description, sort_order) values
  ('Outerwear','outerwear','Tailored coats and jackets.',1),
  ('Shirts','shirts','Poplin, linen and kente-trimmed shirts.',2),
  ('Trousers','trousers','Relaxed and pleated trousers.',3),
  ('Accessories','accessories','Scarves, caps and small leather goods.',4);

insert into public.collections (name, slug, description, sort_order) values
  ('Harmattan 26','harmattan-26','Layers for the dry season.',1),
  ('Essentials','essentials','The pieces we make every year.',2);

insert into public.products (name, slug, description, category_id, price, compare_at_price, sku, fabric, care, badges, featured)
select v.name, v.slug, v.descr, c.id, v.price, v.cmp, v.sku, v.fabric, v.care, v.badges, v.featured
from (values
  ('Adinkra Wool Coat','adinkra-wool-coat','A long, softly structured coat in Italian wool.','outerwear',2400,null,'3TN-001','100% wool','Dry clean only',array['NEW'],true),
  ('Kente Trim Overshirt','kente-trim-overshirt','Cotton overshirt with hand-woven kente trim.','shirts',980,null,'3TN-002','100% cotton, kente trim','Cold wash, line dry',array['LIMITED'],true),
  ('Accra Poplin Shirt','accra-poplin-shirt','Crisp poplin in a relaxed cut.','shirts',650,null,'3TN-003','100% cotton poplin','Machine wash 30°C',array[]::text[],false),
  ('Linen Drawstring Trouser','linen-drawstring-trouser','Breathable linen with a soft drape.','trousers',720,850,'3TN-004','100% linen','Machine wash 30°C',array[]::text[],false),
  ('Pleated Wool Trouser','pleated-wool-trouser','Double-pleated trouser, mid rise.','trousers',1150,null,'3TN-005','Wool blend','Dry clean only',array['NEW'],true),
  ('Gold Stitch Cap','gold-stitch-cap','Six-panel cap with gold thread monogram.','accessories',280,null,'3TN-006','Cotton twill','Spot clean',array[]::text[],false),
  ('Woven Scarf','woven-scarf','Lightweight scarf in a Harmattan palette.','accessories',380,null,'3TN-007','Cotton-silk','Hand wash',array[]::text[],false),
  ('Leather Card Holder','leather-card-holder','Vegetable-tanned leather, hand-finished.','accessories',320,null,'3TN-008','Full-grain leather','Wipe clean',array['SOLD OUT'],false)
) as v(name, slug, descr, cat, price, cmp, sku, fabric, care, badges, featured)
join public.categories c on c.slug = v.cat;

-- Variants: sizes S-XL for clothing, one size for accessories.
insert into public.product_variants (product_id, size, color, sku, stock)
select p.id, s.size, 'Black', p.sku || '-' || s.size, 8
from public.products p
join public.categories c on c.id = p.category_id
cross join (values ('S'),('M'),('L'),('XL')) as s(size)
where c.slug in ('outerwear','shirts','trousers');

insert into public.product_variants (product_id, size, color, sku, stock)
select p.id, 'One size', 'Black', p.sku || '-OS', case when p.slug = 'leather-card-holder' then 0 else 15 end
from public.products p join public.categories c on c.id = p.category_id
where c.slug = 'accessories';

insert into public.collection_products (collection_id, product_id)
select c.id, p.id from public.collections c, public.products p
where (c.slug = 'harmattan-26' and p.slug in ('adinkra-wool-coat','pleated-wool-trouser','woven-scarf'))
   or (c.slug = 'essentials' and p.slug in ('accra-poplin-shirt','linen-drawstring-trouser','gold-stitch-cap'));

insert into public.delivery_zones (region, town, fee, free_over, is_pickup, pickup_address) values
  ('Ashanti','Kumasi',20,500,false,null),
  ('Greater Accra','Accra',35,800,false,null),
  ('Other regions',null,60,null,false,null),
  ('Ashanti','Kumasi (Pickup)',0,null,true,'3TN Studio, Kumasi');

insert into public.nav_items (area, label, href, sort_order) values
  ('header','Shop','/shop',1), ('header','Our Story','/about',2), ('header','Contact','/contact',3),
  ('footer','Shipping & Returns','/shipping-returns',1), ('footer','Privacy Policy','/privacy',2), ('footer','Terms','/terms',3);

insert into public.pages (slug, title, seo_title, seo_description) values
  ('home','Home','3TN | Luxury clothing from Ghana','Quiet luxury, cut in Ghana.'),
  ('about','Our Story','Our Story | 3TN','The house behind 3TN.'),
  ('contact','Contact','Contact | 3TN','Get in touch with 3TN.');

insert into public.page_sections (page_id, section_type, sort_order, content)
select p.id, s.t, s.o, s.c::jsonb from public.pages p
join (values
  ('home','hero',1,'{"eyebrow":"Accra · Kumasi · Worldwide","title":"3TN","tagline":"Quiet luxury, cut in Ghana.","primary":{"label":"Shop the Collection","href":"/shop"},"secondary":{"label":"Explore Lookbook","href":"/lookbook"}}'),
  ('home','featured_collection',2,'{"eyebrow":"Harmattan 26","title":"The Season Edit","collection":"harmattan-26"}'),
  ('home','product_row',3,'{"eyebrow":"Just in","title":"New Arrivals","filter":"new"}'),
  ('home','text_block',4,'{"eyebrow":"The House","title":"Made slowly, worn for years","body":"We cut fewer pieces, in better cloth, and finish them by hand in Ghana."}'),
  ('home','newsletter',5,'{"eyebrow":"Letters","title":"Join the list","body":"New collections and private previews. Nothing more."}'),
  ('about','text_block',1,'{"eyebrow":"The House","title":"Our Story","body":"3TN is a Ghanaian house of considered clothing."}')
) as s(slug,t,o,c) on s.slug = p.slug;

-- ---------------------------------------------------------------
-- PROMOTE THE FIRST USER TO OWNER
-- 1) Sign up once via Supabase Auth (Dashboard > Authentication > Add user).
-- 2) Run this in the SQL editor (it runs as postgres, so the role trigger allows it):
--
--   update public.profiles set role = 'owner'
--   where id = (select id from auth.users order by created_at asc limit 1);
-- ---------------------------------------------------------------
