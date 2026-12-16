'use server'

import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { revalidatePath } from 'next/cache'

const ALLOWED_BIODATA_CHANGE_FIELDS = new Set([
  'gender',
  'dob',
  'contact_address',
  'guardian_phone',
  'home_town',
  'state',
  'lga',
  'guardian_name',
  'guardian_relationship',
])

async function ensureAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) throw new Error('Unauthorized')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    throw new Error('Permission denied: Administrator role required')
  }
}

export async function submitChangeRequest(requestedChanges: Record<string, any>, reason: string, proofUrl?: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return { success: false, error: 'Unauthorized' }
  }

  // Check if there's already a pending request
  const { data: existing } = await supabase
    .from('change_requests')
    .select('id')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .maybeSingle()

  if (existing) {
    return { success: false, error: 'You already have a pending change request. Please wait for admin review.' }
  }

  const { error } = await supabase
    .from('change_requests')
    .insert({
      user_id: user.id,
      requested_changes: requestedChanges,
      reason,
      proof_url: proofUrl,
      status: 'pending'
    })

  if (error) {
    console.error('Error submitting change request:', error)
    return { success: false, error: 'Failed to submit request' }
  }

  revalidatePath('/dashboard/biodata')
  return { success: true }
}

export async function getPendingRequests() {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('change_requests')
    .select(`
      *,
      profiles:user_id (
        full_name,
        email,
        school_name,
        current_class
      )
    `)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching requests:', error)
    return []
  }

  return data
}

export async function processChangeRequest(requestId: string, _userId: string, status: 'approved' | 'rejected', _changes?: any, feedback?: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  // Fetch authoritative request from DB rather than trusting client-passed userId or changes
  const { data: requestRecord, error: fetchError } = await supabase
    .from('change_requests')
    .select('id, user_id, requested_changes, status')
    .eq('id', requestId)
    .single()

  if (fetchError || !requestRecord) {
    throw new Error('Change request not found')
  }

  if (requestRecord.status !== 'pending') {
    throw new Error(`Change request has already been ${requestRecord.status}`)
  }

  // 1. Update the request status
  const { error: requestError } = await supabase
    .from('change_requests')
    .update({
      status,
      admin_feedback: feedback || null,
      updated_at: new Date().toISOString()
    })
    .eq('id', requestId)

  if (requestError) {
    console.error('Error updating request status:', requestError)
    throw new Error('Failed to update request status')
  }

  // 2. If approved, apply allowlisted changes to student_biodata
  if (status === 'approved' && requestRecord.requested_changes && typeof requestRecord.requested_changes === 'object') {
    const safeChanges: Record<string, any> = {}
    for (const [key, value] of Object.entries(requestRecord.requested_changes)) {
      if (ALLOWED_BIODATA_CHANGE_FIELDS.has(key) && value !== undefined) {
        safeChanges[key] = key === 'dob' && value === '' ? null : value
      }
    }

    if (Object.keys(safeChanges).length > 0) {
      const { error: updateError } = await supabase
        .from('student_biodata')
        .update(safeChanges)
        .eq('user_id', requestRecord.user_id)

      if (updateError) {
        console.error('Error applying changes:', updateError)
        throw new Error('Status updated, but failed to apply changes to bio data')
      }
    }
  }

  revalidatePath('/admin/requests')
  revalidatePath('/dashboard/biodata')

  return { success: true }
}
