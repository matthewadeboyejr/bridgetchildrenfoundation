-- Fix performance_records schema to match application code
-- The code inserts: level, term, session, gpa, documents_url, status
-- The table currently has: level, semester, courses, gpa, cgpa, scale

-- Add missing columns
ALTER TABLE public.performance_records
ADD COLUMN IF NOT EXISTS term text,
ADD COLUMN IF NOT EXISTS session text,
ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected'));

-- Make 'semester' and 'courses' optional since the new flow doesn't use them
ALTER TABLE public.performance_records
ALTER COLUMN semester DROP NOT NULL,
ALTER COLUMN courses DROP NOT NULL;

-- Remove the unique constraint that conflicts with the new term/session model
-- (the old one was on student_id, level, semester)
ALTER TABLE public.performance_records
DROP CONSTRAINT IF EXISTS performance_records_student_id_level_semester_key;

-- Add a new unique constraint based on the actual fields used
ALTER TABLE public.performance_records
ADD CONSTRAINT performance_records_student_term_session_key
UNIQUE (student_id, level, term, session);
