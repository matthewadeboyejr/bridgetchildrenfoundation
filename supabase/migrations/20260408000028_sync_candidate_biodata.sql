-- Add missing biodata fields to scholarship_candidates for onboarding
alter table public.scholarship_candidates 
add column if not exists dob date,
add column if not exists home_town text,
add column if not exists state text,
add column if not exists lga text,
add column if not exists gender text check (gender in ('Male', 'Female', 'Other')),
add column if not exists guardian_relationship text,
add column if not exists school_type text check (school_type in ('secondary', 'university'));

-- Ensure reg_no is not required during onboarding as it will be auto-generated
alter table public.scholarship_candidates drop column if exists reg_no;
