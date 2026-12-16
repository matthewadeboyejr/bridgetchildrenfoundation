'use server'

import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'

export async function updatePasswordAndClearFlag(password: string) {
  const supabase = await createClient()

  // 1. Verify active session
  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) {
    return { success: false, error: 'Session expired. Please sign in again.' }
  }

  // 2. Update password in Auth
  const { error: authError } = await supabase.auth.updateUser({
    password,
  })

  if (authError) {
    return { success: false, error: authError.message }
  }

  // 3. Clear requires_password_reset flag reliably via admin client (scoped to verified user.id)
  const adminSupabase = createAdminClient()
  const { data: updatedProfile, error: profileError } = await adminSupabase
    .from('profiles')
    .update({
      requires_password_reset: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)
    .select('role')
    .single()

  if (profileError) {
    console.error('Failed to clear password reset flag:', profileError)
    return { success: false, error: 'Password updated, but failed to unlock account. Please try again.' }
  }

  return { success: true, role: updatedProfile?.role ?? null }
}
