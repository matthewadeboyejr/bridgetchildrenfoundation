-- Add requires_password_reset to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS requires_password_reset boolean DEFAULT false;
