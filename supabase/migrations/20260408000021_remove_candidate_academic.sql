-- Migration to remove academic_average from scholarship_candidates
-- We are removing this as performance is now handled after approval.

ALTER TABLE public.scholarship_candidates 
DROP COLUMN IF EXISTS academic_average;
