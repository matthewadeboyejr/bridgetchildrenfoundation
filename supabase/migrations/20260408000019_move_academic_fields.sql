-- 1. Add academic fields to student_biodata
ALTER TABLE public.student_biodata 
ADD COLUMN IF NOT EXISTS school_name text,
ADD COLUMN IF NOT EXISTS school_type text,
ADD COLUMN IF NOT EXISTS admission_year integer;

-- 2. Migrate data from profiles to student_biodata
UPDATE public.student_biodata b
SET 
    school_name = p.school_name,
    school_type = p.school_type,
    admission_year = p.admission_year
FROM public.profiles p
WHERE b.user_id = p.id;

-- 3. Final cleanup of profiles table
ALTER TABLE public.profiles 
DROP COLUMN IF EXISTS school_name,
DROP COLUMN IF EXISTS school_type,
DROP COLUMN IF EXISTS admission_year;

-- Note: current_class and school_address were already handled in previous migrations.
