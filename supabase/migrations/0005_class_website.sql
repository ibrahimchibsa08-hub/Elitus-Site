create table gallery_halls (id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null, blurb text, sort int not null default 0);
create table gallery_items (
  id uuid primary key default gen_random_uuid(),
  hall_id uuid references gallery_halls on delete set null,
  kind text not null check (kind in ('image','video')),
  title text not null, caption text, taken_on date,
  file_path text, thumb_path text, external_url text, width int, height int,
  published boolean not null default true,
  created_by uuid references profiles default auth.uid(), created_at timestamptz default now(),
  check (file_path is not null or external_url is not null));
create table representatives (id uuid primary key default gen_random_uuid(), full_name text not null, role text not null, programme text check (programme in ('MBBS','BDS')), bio text, photo_path text, sort int not null default 0);
create table site_settings (key text primary key, value jsonb not null);
create index on gallery_items (hall_id, created_at desc);
alter table gallery_halls enable row level security; alter table gallery_items enable row level security;
alter table representatives enable row level security; alter table site_settings enable row level security;
create policy public_read on gallery_halls for select to anon, authenticated using (true);
create policy public_read on representatives for select to anon, authenticated using (true);
create policy public_read on site_settings for select to anon, authenticated using (true);
create policy public_read on gallery_items for select to anon using (published);
create policy staff_read on gallery_items for select to authenticated using (published or is_staff());
create policy staff_write on gallery_halls for all to authenticated using (is_staff()) with check (is_staff());
create policy staff_write on gallery_items for all to authenticated using (is_staff()) with check (is_staff());
create policy admin_write on representatives for all to authenticated using (is_admin()) with check (is_admin());
create policy admin_write on site_settings for all to authenticated using (is_admin()) with check (is_admin());
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('gallery','gallery',true,52428800, array['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime']);
create policy gallery_staff_write on storage.objects for insert to authenticated with check (bucket_id = 'gallery' and public.is_staff());
create policy gallery_staff_update on storage.objects for update to authenticated using (bucket_id = 'gallery' and public.is_staff());
create policy gallery_staff_delete on storage.objects for delete to authenticated using (bucket_id = 'gallery' and public.is_staff());
insert into gallery_halls (name, slug, blurb, sort) values
 ('Orientation & Matriculation','orientation','Where the journey began.',1),('Lectures & Labs','lectures-labs','Learning together, day by day.',2),
 ('Events & Outings','events','Moments beyond the classroom.',3),('Class Life','class-life','The people behind the white coats.',4),('Achievements','achievements','Milestones worth remembering.',5);
insert into site_settings (key, value) values
 ('about', to_jsonb('The Elitus Medics 25 is the MBBS and BDS class of Bayero University Kano, intake 2025. We are one class, one community and one academic home: studying together, supporting each other and growing into the doctors and dentists our communities need.'::text)),
 ('app_url', to_jsonb(''::text));
