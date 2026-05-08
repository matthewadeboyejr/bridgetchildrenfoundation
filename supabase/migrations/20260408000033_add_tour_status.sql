-- Add onboarding tour status to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS has_completed_tour boolean DEFAULT false;
