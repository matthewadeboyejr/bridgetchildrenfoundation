-- Migration 000015: Stipend Management & Bank Details

-- 1. Update Profiles for Financial Info
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS bank_details jsonb DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS stipend_amount numeric DEFAULT 0;

-- 2. Create Stipend Disbursements Table
CREATE TABLE IF NOT EXISTS public.stipend_disbursements (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  term text NOT NULL, -- e.g. "Term 1", "Term 2"
  session text NOT NULL, -- e.g. "2023/2024"
  status text DEFAULT 'disbursed' CHECK (status IN ('pending', 'disbursed')),
  payment_date timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  reference text, -- Transaction reference/ID
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Enable RLS on Disbursements
ALTER TABLE public.stipend_disbursements ENABLE ROW LEVEL SECURITY;

-- Students can view their own payment history
CREATE POLICY "Students can view own disbursements" 
ON public.stipend_disbursements FOR SELECT
TO authenticated
USING (auth.uid() = student_id);

-- Admins can manage all disbursements
CREATE POLICY "Admins can manage all disbursements" 
ON public.stipend_disbursements FOR ALL
TO authenticated
USING (public.is_admin());
