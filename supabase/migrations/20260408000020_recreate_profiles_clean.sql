-- 1. Drop existing profiles table (CASCADE will handle dependent views/triggers)
DROP TABLE IF EXISTS public.profiles CASCADE;

-- 2. Create clean profiles table
CREATE TABLE public.profiles (
    id uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    full_name text,
    email text UNIQUE NOT NULL,
    phone text,
    role text CHECK (role IN ('admin', 'student')) DEFAULT 'student',
    verification_status text CHECK (verification_status IN ('pending', 'submitted', 'verified', 'rejected')) DEFAULT 'pending',
    verification_feedback text,
    stipend_amount numeric DEFAULT 0,
    bank_details jsonb DEFAULT '{}'::jsonb,
    is_performance_requested boolean DEFAULT false,
    performance_status text CHECK (performance_status IN ('none', 'requested', 'submitted', 'verified', 'rejected')) DEFAULT 'none',
    scholarship_status text CHECK (scholarship_status IN ('active', 'withdrawn', 'grace_period')) DEFAULT 'active',
    requires_password_reset boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- 3. Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 4. Essential Policies
CREATE POLICY "Public profiles are viewable by everyone." ON public.profiles
    FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile." ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile." ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

-- 5. Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
