-- Migration to add school_type to scholarship_candidates

ALTER TABLE public.scholarship_candidates 
ADD COLUMN IF NOT EXISTS school_type text 
CHECK (school_type IN ('Secondary', 'University'));
