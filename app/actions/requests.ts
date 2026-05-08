'use server'

import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { revalidatePath } from 'next/cache'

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
    .single()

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
  const supabase = await createClient()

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

export async function processChangeRequest(requestId: string, userId: string, status: 'approved' | 'rejected', changes?: any, feedback?: string) {
  // Use Admin Client to ensure we have permission to update student records
  const supabase = createAdminClient()

  // 1. Update the request status
  const { error: requestError } = await supabase
    .from('change_requests')
    .update({
      status,
      admin_feedback: feedback,
      updated_at: new Date().toISOString()
    })
    .eq('id', requestId)

  if (requestError) {
    console.error('Error updating request status:', requestError)
    throw new Error('Failed to update request status')
  }

  // 2. If approved, apply the changes to student_biodata
  if (status === 'approved' && changes) {
    const { error: updateError } = await supabase
      .from('student_biodata')
      .update(changes)
      .eq('user_id', userId)

    if (updateError) {
      console.error('Error applying changes:', updateError)
      throw new Error('Status updated, but failed to apply changes to bio data')
    }
  }

  revalidatePath('/admin/requests')
  revalidatePath('/dashboard/biodata')

  return { success: true }
}
