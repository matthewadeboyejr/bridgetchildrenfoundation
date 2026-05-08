-- Explicitly update bucket visibility to public
update storage.buckets 
set public = true 
where id = 'request_proofs';

-- Re-ensure the bucket exists just in case
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'request_proofs', 
  'request_proofs', 
  true, 
  5242880, 
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
) on conflict (id) do update set 
  public = true;
