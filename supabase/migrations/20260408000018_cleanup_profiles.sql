-- 1. Ensure biodata records exist for all students to prevent data loss
INSERT INTO public.student_biodata (user_id)
SELECT id FROM public.profiles 
WHERE role = 'student'
ON CONFLICT (user_id) DO NOTHING;

-- 2. Move existing data from profiles to student_biodata
UPDATE public.student_biodata b
SET 
    contact_address = p.permanent_address,
    guardian_name = p.parent_guardian_name,
    guardian_phone = p.parent_guardian_phone
FROM public.profiles p
WHERE b.user_id = p.id
AND p.role = 'student';

-- 3. Drop redundant columns from profiles table
ALTER TABLE public.profiles 
DROP COLUMN IF EXISTS permanent_address,
DROP COLUMN IF EXISTS school_address,
DROP COLUMN IF EXISTS parent_guardian_name,
DROP COLUMN IF EXISTS parent_guardian_phone,
DROP COLUMN IF EXISTS current_class;

-- Note: We are KEEPING school_name and admission_year in profiles 
-- as they are part of the core student identity for filtering.
