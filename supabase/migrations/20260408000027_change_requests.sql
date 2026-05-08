-- Create Change Requests table for student biodata updates
create table if not exists public.change_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade not null,
  requested_changes jsonb not null, -- e.g. { "contact_address": "123 New St", "guardian_phone": "080..." }
  reason text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_feedback text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Enable RLS
alter table public.change_requests enable row level security;

-- Policies
create policy "Students can view their own change requests"
  on public.change_requests for select
  using (auth.uid() = user_id);

create policy "Students can create change requests"
  on public.change_requests for insert
  with check (auth.uid() = user_id);

create policy "Admins can view all change requests"
  on public.change_requests for select
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

create policy "Admins can update change requests"
  on public.change_requests for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Index for performance
create index if not exists idx_change_requests_user_id on public.change_requests(user_id);
create index if not exists idx_change_requests_status on public.change_requests(status);
