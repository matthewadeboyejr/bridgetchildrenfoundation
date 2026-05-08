-- Migration: Restore admin profile and fix auth trigger
-- This fixes the logout loop caused by missing profile records after the profiles table was recreated

-- 1. Re-create the handle_new_user trigger function (dropped when table was recreated in migration 20)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Re-attach the trigger (it was dropped with CASCADE when the table was recreated)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Restore profile rows for ALL existing auth users who are missing a profile record
INSERT INTO public.profiles (id, full_name, email, role)
SELECT 
  au.id,
  COALESCE(au.raw_user_meta_data->>'full_name', split_part(au.email, '@', 1)),
  au.email,
  'student'
FROM auth.users au
LEFT JOIN public.profiles p ON p.id = au.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- 4. Promote the FIRST user (oldest account) to admin
-- This safely restores your admin access
UPDATE public.profiles
SET role = 'admin'
WHERE id = (
  SELECT id FROM auth.users ORDER BY created_at ASC LIMIT 1
);
