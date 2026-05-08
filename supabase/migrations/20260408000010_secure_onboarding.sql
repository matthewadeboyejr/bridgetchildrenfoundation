-- Revoke public access to scholarship_candidates
-- This migration drops the insecure policies that allowed anonymous users to select and update rows based on client-side token verification.

-- Drop the anonymous read policy
drop policy if exists "Candidates can view their own record" on public.scholarship_candidates;

-- Drop the anonymous update policy
drop policy if exists "Candidates can update their own record using token" on public.scholarship_candidates;

-- Note: The "Admins have full access to scholarship_candidates" policy remains intact.
-- All candidate onboarding operations (fetching and updating) will now be handled by secure Server Actions using the Service Role Key.
