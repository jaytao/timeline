-- Enable RLS
alter table profiles enable row level security;
alter table entries enable row level security;
alter table photos enable row level security;

-- profiles
create policy "profiles_select_own_or_public"
  on profiles for select
  using (is_public or id = auth.uid());

create policy "profiles_insert_own"
  on profiles for insert
  with check (id = auth.uid());

create policy "profiles_update_own"
  on profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- entries
create policy "entries_select_own_or_public"
  on entries for select
  using (user_id = auth.uid() or is_public);

create policy "entries_insert_own"
  on entries for insert
  with check (user_id = auth.uid());

create policy "entries_update_own"
  on entries for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "entries_delete_own"
  on entries for delete
  using (user_id = auth.uid());

-- photos (visibility/write access follows the parent entry)
create policy "photos_select_via_entry"
  on photos for select
  using (
    exists (
      select 1 from entries e
      where e.id = photos.entry_id
        and (e.user_id = auth.uid() or e.is_public)
    )
  );

create policy "photos_insert_via_entry"
  on photos for insert
  with check (
    exists (
      select 1 from entries e
      where e.id = photos.entry_id
        and e.user_id = auth.uid()
    )
  );

create policy "photos_update_via_entry"
  on photos for update
  using (
    exists (
      select 1 from entries e
      where e.id = photos.entry_id
        and e.user_id = auth.uid()
    )
  );

create policy "photos_delete_via_entry"
  on photos for delete
  using (
    exists (
      select 1 from entries e
      where e.id = photos.entry_id
        and e.user_id = auth.uid()
    )
  );

-- storage: users may only read/write objects under their own uid folder.
-- Public viewers never hit storage directly - the web server mints
-- short-TTL signed URLs for public entries using the service-role key.
create policy "photos_bucket_owner_select"
  on storage.objects for select
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "photos_bucket_owner_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "photos_bucket_owner_update"
  on storage.objects for update
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "photos_bucket_owner_delete"
  on storage.objects for delete
  using (
    bucket_id = 'photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
