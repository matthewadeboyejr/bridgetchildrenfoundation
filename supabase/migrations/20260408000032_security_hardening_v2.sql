-- Security Hardening v2
-- Fix: Remove any leftover open select policy on scholarship_candidates.
-- Candidates only interact via Server Actions (using Admin Client), so no public SELECT needed.
-- Admins already have full access via the existing "is_admin()" policy.

DROP POLICY IF EXISTS "Candidates can view their own record" ON public.scholarship_candidates;

-- NOTE: We intentionally do NOT restrict candidate_documents uploads to authenticated users.
-- Candidates are unauthenticated during onboarding (they don't have accounts yet).
-- The bucket is PRIVATE (read protected) — only admins can view uploaded files.
-- Upload paths are namespaced by candidate.id (from the server) making them hard to guess.
-- This is acceptable security for a private, write-only upload surface.
