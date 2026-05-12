'use server'

import { createAdminClient } from '@/utils/supabase/admin'

export async function getCandidateByToken(token: string) {
  const supabase = createAdminClient()

  // Use the admin client to bypass RLS, allowing us to safely fetch exactly the record requested
  // without exposing the table to anonymous SELECT queries.
  const { data, error } = await supabase
    .from('scholarship_candidates')
    .select('id, full_name, email, contact_number, status, invite_token')
    .eq('invite_token', token)
    .single()

  if (error || !data) {
    return { success: false, error: `Invitation error: ${error?.message || 'Token not found'}` }
  }

  if (data.status !== 'invited') {
    return { success: false, error: `This invitation is already ${data.status} and cannot be modified.` }
  }

  return { success: true, data }
}

export async function submitCandidateDetails(token: string, formData: any, uploadedUrls: string[]) {
  const supabase = createAdminClient()

  // Verify the token again just to be safe
  const { data: candidate } = await supabase
    .from('scholarship_candidates')
    .select('id, status')
    .eq('invite_token', token)
    .single()

  if (!candidate || candidate.status !== 'invited') {
    return { success: false, error: 'Invalid or expired invitation.' }
  }

  // Allowlist only safe fields — never spread untrusted client input directly
  const safeUpdate: Record<string, any> = {}
  const allowedFields = [
    'full_name', 'contact_number', 'gender', 'dob', 'home_town', 'state', 'lga',
    'parent_guardian_name', 'parent_guardian_phone', 'guardian_relationship',
    'permanent_address', 'school_name', 'school_address', 'school_contact_number',
    'school_type', 'current_class', 'academic_average'
  ]
  for (const field of allowedFields) {
    if (formData[field] !== undefined) {
      // Convert empty strings to null for the 'dob' field to avoid database syntax errors
      if (field === 'dob' && formData[field] === '') {
        safeUpdate[field] = null
      } else {
        safeUpdate[field] = formData[field]
      }
    }
  }

  // Update the record with safe fields, document urls, and move status to pending_review
  const { error } = await supabase
    .from('scholarship_candidates')
    .update({
      ...safeUpdate,
      documents_url: uploadedUrls,
      status: 'pending_review'
    })
    .eq('invite_token', token)

  if (error) {
    return { success: false, error: error.message || 'Database update failed.' }
  }

  return { success: true }
}
