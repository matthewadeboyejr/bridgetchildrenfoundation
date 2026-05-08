-- Add proof_url to change_requests
alter table public.change_requests 
add column if not exists proof_url text;
