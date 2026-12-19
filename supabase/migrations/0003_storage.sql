-- Public-read buckets; only admins may write. MIME and size are enforced by the bucket itself.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-images',   'product-images',   true, 5242880, array['image/jpeg','image/png','image/webp','image/avif']),
  ('animation-images', 'animation-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif']),
  ('site-media',       'site-media',       true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;  -- no SVG, ever

create policy "public read site buckets" on storage.objects for select
  using (bucket_id in ('product-images','animation-images','site-media'));

create policy "admin upload site buckets" on storage.objects for insert
  with check (bucket_id in ('product-images','animation-images','site-media') and public.is_admin());
create policy "admin update site buckets" on storage.objects for update
  using (bucket_id in ('product-images','animation-images','site-media') and public.is_admin());
create policy "admin delete site buckets" on storage.objects for delete
  using (bucket_id in ('product-images','animation-images','site-media') and public.is_admin());
