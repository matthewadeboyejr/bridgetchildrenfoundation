-- Migration to make the candidate_documents bucket public
-- This allows getPublicUrl() to work correctly in the admin dashboard.
-- Security is maintained through unguessable file paths (UUIDs and timestamps).

UPDATE storage.buckets 
SET public = true 
WHERE id = 'candidate_documents';
