-- Create student_biodata table
CREATE TABLE IF NOT EXISTS public.student_biodata (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE NOT NULL,
    reg_no text,
    dob date,
    home_town text,
    country text DEFAULT 'Nigeria',
    state text,
    lga text,
    contact_address text,
    place_of_birth text,
    gender text CHECK (gender IN ('Male', 'Female', 'Other')),
    tribe text,
    religion text,
    marital_status text,
    blood_group text,
    genotype text,
    disability text,
    guardian_name text,
    guardian_phone text,
    guardian_address text,
    guardian_relationship text,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.student_biodata ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Students can view their own biodata" 
ON public.student_biodata FOR SELECT 
TO authenticated 
USING (auth.uid() = user_id);

CREATE POLICY "Students can update their own biodata" 
ON public.student_biodata FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id);

CREATE POLICY "Students can insert their own biodata" 
ON public.student_biodata FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins have full access to student biodata"
ON public.student_biodata FOR ALL
TO authenticated
USING (
  exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  )
);

-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_student_biodata_updated_at
    BEFORE UPDATE ON public.student_biodata
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
