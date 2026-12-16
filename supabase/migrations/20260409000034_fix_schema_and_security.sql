-- Migration 000034: Fix schema inconsistencies, restore CASCADE-dropped constraints/policies, and harden security

-- 1. Add missing school columns to student_biodata (used by onboarding & approveCandidateToStudent)
ALTER TABLE public.student_biodata
  ADD COLUMN IF NOT EXISTS school_address text,
  ADD COLUMN IF NOT EXISTS school_contact_number text;

-- 2. Normalize school_type casing and unify CHECK constraints to ('Secondary', 'University')
DO $$
DECLARE
  con record;
BEGIN
  -- Drop any existing school_type check constraints on scholarship_candidates
  FOR con IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public'
      AND t.relname = 'scholarship_candidates'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%school_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.scholarship_candidates DROP CONSTRAINT IF EXISTS %I', con.conname);
  END LOOP;

  -- Normalize any existing lowercase values before adding canonical constraint
  UPDATE public.scholarship_candidates
  SET school_type = initcap(school_type)
  WHERE school_type IS NOT NULL AND lower(school_type) IN ('secondary', 'university');

  ALTER TABLE public.scholarship_candidates
    ADD CONSTRAINT scholarship_candidates_school_type_check
    CHECK (school_type IN ('Secondary', 'University'));
END $$;

DO $$
BEGIN
  IF to_regclass('public.profiles') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint
       WHERE conname = 'profiles_school_type_check'
         AND conrelid = to_regclass('public.profiles')
     ) THEN
    UPDATE public.profiles
    SET school_type = initcap(school_type)
    WHERE school_type IS NOT NULL AND lower(school_type) IN ('secondary', 'university');

    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_school_type_check
      CHECK (school_type IN ('Secondary', 'University'));
  END IF;
END $$;

-- 3. Ensure stipend_disbursements exists (in case migration 15 was not applied) and restore foreign keys dropped by CASCADE in migration 20
CREATE TABLE IF NOT EXISTS public.stipend_disbursements (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  term text NOT NULL,
  session text NOT NULL,
  status text DEFAULT 'disbursed' CHECK (status IN ('pending', 'disbursed')),
  payment_date timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  reference text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.stipend_disbursements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can view own disbursements" ON public.stipend_disbursements;
CREATE POLICY "Students can view own disbursements"
  ON public.stipend_disbursements FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "Admins can manage all disbursements" ON public.stipend_disbursements;
CREATE POLICY "Admins can manage all disbursements"
  ON public.stipend_disbursements FOR ALL
  TO authenticated
  USING (public.is_admin());

DO $$
BEGIN
  IF to_regclass('public.student_biodata') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'student_biodata_user_id_fkey' AND conrelid = to_regclass('public.student_biodata')) THEN
    ALTER TABLE public.student_biodata
      ADD CONSTRAINT student_biodata_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF to_regclass('public.performance_records') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'performance_records_student_id_fkey' AND conrelid = to_regclass('public.performance_records')) THEN
    ALTER TABLE public.performance_records
      ADD CONSTRAINT performance_records_student_id_fkey
      FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF to_regclass('public.stipend_disbursements') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'stipend_disbursements_student_id_fkey' AND conrelid = to_regclass('public.stipend_disbursements')) THEN
    ALTER TABLE public.stipend_disbursements
      ADD CONSTRAINT stipend_disbursements_student_id_fkey
      FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF to_regclass('public.applications') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'applications_student_id_fkey' AND conrelid = to_regclass('public.applications')) THEN
    ALTER TABLE public.applications
      ADD CONSTRAINT applications_student_id_fkey
      FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;

  IF to_regclass('public.notifications') IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'notifications_user_id_fkey' AND conrelid = to_regclass('public.notifications')) THEN
    ALTER TABLE public.notifications
      ADD CONSTRAINT notifications_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

-- 4. Restore admin RLS policy on student_biodata (dropped by CASCADE in migration 20)
DROP POLICY IF EXISTS "Admins have full access to student biodata" ON public.student_biodata;
CREATE POLICY "Admins have full access to student biodata"
  ON public.student_biodata FOR ALL
  TO authenticated
  USING (public.is_admin());

-- 5. Tighten profiles RLS (replace overly permissive SELECT policy from migration 20)
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can manage all profiles"
  ON public.profiles FOR ALL
  TO authenticated
  USING (public.is_admin());

-- Prevent non-admin authenticated users from escalating privileges or altering stipend/status fields
CREATE OR REPLACE FUNCTION public.prevent_privileged_profile_updates()
RETURNS TRIGGER AS $$
BEGIN
  IF auth.role() = 'authenticated' AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.stipend_amount IS DISTINCT FROM OLD.stipend_amount
       OR NEW.scholarship_status IS DISTINCT FROM OLD.scholarship_status
       OR NEW.verification_status IS DISTINCT FROM OLD.verification_status
       OR NEW.verification_feedback IS DISTINCT FROM OLD.verification_feedback THEN
      RAISE EXCEPTION 'Permission denied: cannot modify privileged profile fields';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS enforce_privileged_profile_updates ON public.profiles;
CREATE TRIGGER enforce_privileged_profile_updates
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_privileged_profile_updates();

-- 6. Make candidate_documents private (admins access via signed URLs)
UPDATE storage.buckets
SET public = false
WHERE id = 'candidate_documents';
