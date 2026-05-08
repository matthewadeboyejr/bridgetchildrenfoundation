-- Migration 000014: Performance Uploads Support

-- 1. Add transcript_url to performance_records
ALTER TABLE public.performance_records 
ADD COLUMN IF NOT EXISTS transcript_url text;

-- 2. Create Storage Bucket for Performance Documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'performance_documents', 
  'performance_documents', 
  true, 
  10485760, -- 10MB limit
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
) ON CONFLICT (id) DO UPDATE SET 
  public = EXCLUDED.public,
  allowed_mime_types = EXCLUDED.allowed_mime_types,
  file_size_limit = EXCLUDED.file_size_limit;

-- 3. Storage Policies for performance_documents
-- Allow students to upload their own documents
CREATE POLICY "Students can upload own performance docs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'performance_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow students to view their own documents
CREATE POLICY "Students can view own performance docs"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'performance_documents' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Allow admins to view all documents
CREATE POLICY "Admins can view all performance docs"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'performance_documents' AND public.is_admin());
