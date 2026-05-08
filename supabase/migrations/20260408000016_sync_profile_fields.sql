-- Migration to sync onboarding fields to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS phone text,
ADD COLUMN IF NOT EXISTS permanent_address text,
ADD COLUMN IF NOT EXISTS school_name text,
ADD COLUMN IF NOT EXISTS school_type text,
ADD COLUMN IF NOT EXISTS school_address text,
ADD COLUMN IF NOT EXISTS parent_guardian_name text,
ADD COLUMN IF NOT EXISTS parent_guardian_phone text,
ADD COLUMN IF NOT EXISTS current_class text;

-- Add check constraint for school_type if not already handled by logic
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_school_type_check') THEN
        ALTER TABLE public.profiles ADD CONSTRAINT profiles_school_type_check CHECK (school_type IN ('Secondary', 'University'));
    END IF;
END $$;
