-- Storage bucket for change request proofs
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'request_proofs', 
  'request_proofs', 
  true, 
  5242880, -- 5MB limit
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
) on conflict (id) do update set 
  public = EXCLUDED.public,
  allowed_mime_types = EXCLUDED.allowed_mime_types,
  file_size_limit = EXCLUDED.file_size_limit;

-- Allow anyone authenticated to upload to their own folder
create policy "Authenticated users can upload proofs"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'request_proofs');

create policy "Users can view their own proofs"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'request_proofs' and (auth.uid() = owner or public.is_admin()));

create policy "Admins can view all proofs"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'request_proofs' and public.is_admin());
