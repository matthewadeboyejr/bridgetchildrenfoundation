-- Add academic identity columns back to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS school_name text,
ADD COLUMN IF NOT EXISTS school_type text,
ADD COLUMN IF NOT EXISTS current_class text,
ADD COLUMN IF NOT EXISTS admission_year integer;
