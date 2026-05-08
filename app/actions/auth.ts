'use server'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updatePasswordAndClearFlag(password: string) {
  const supabase = await createClient()

  // 1. Update Password in Auth
  const { error: authError } = await supabase.auth.updateUser({
    password: password
  })

  if (authError) {
    return { success: false, error: authError.message }
  }

  // 2. Clear flag in Profile
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ requires_password_reset: false })
      .eq('id', user.id)

    if (profileError) {
      console.error('Failed to clear password reset flag:', profileError)
      // We don't return false here because the password WAS updated.
      // The middleware will still block them, but they can try again or admin can fix.
      // But actually, it should work.
    }
  }

  revalidatePath('/', 'layout')
  return { success: true }
}
