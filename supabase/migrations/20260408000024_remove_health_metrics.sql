-- Remove Health Metrics columns from student_biodata table
ALTER TABLE public.student_biodata
DROP COLUMN IF EXISTS blood_group,
DROP COLUMN IF EXISTS genotype,
DROP COLUMN IF EXISTS disability,
DROP COLUMN IF EXISTS tribe,
DROP COLUMN IF EXISTS religion,
DROP COLUMN IF EXISTS marital_status,
DROP COLUMN IF EXISTS place_of_birth;
