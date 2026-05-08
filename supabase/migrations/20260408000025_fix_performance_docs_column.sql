-- Rename and convert transcript_url to documents_url (text array) in performance_records
-- This aligns the database with the application code which uses documents_url as an array

-- 1. Add the new documents_url array column
ALTER TABLE public.performance_records
ADD COLUMN IF NOT EXISTS documents_url text[];

-- 2. Migrate any existing data from transcript_url to documents_url
UPDATE public.performance_records
SET documents_url = ARRAY[transcript_url]
WHERE transcript_url IS NOT NULL AND documents_url IS NULL;

-- 3. Drop the old column
ALTER TABLE public.performance_records
DROP COLUMN IF EXISTS transcript_url;
