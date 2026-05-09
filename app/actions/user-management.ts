'use server'

import { createAdminClient } from '@/utils/supabase/admin'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { sendAdminInvitationEmail } from './email'

async function ensureAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') throw new Error('Permission denied: Administrator role required')
}

export async function inviteUser(formData: FormData) {
  await ensureAdmin()

  const email = formData.get('email') as string
  const fullName = formData.get('full_name') as string
  const role = formData.get('role') as string || 'student'

  if (!email || !fullName) {
    return { error: 'Email and Full Name are required' }
  }

  const supabaseAdmin = createAdminClient()

  // 1. Generate a temporary password
  const tempPassword = Math.random().toString(36).slice(-10) + 'A1!'

  // 2. Create the user directly (this avoids sending the default Supabase invite email)
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true, // Auto-confirm so they can just log in
    user_metadata: { full_name: fullName }
  })

  if (authError) {
    return { error: authError.message }
  }

  // 3. Provision the profile and force password reset
  if (authData.user) {
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: authData.user.id,
        email: email,
        full_name: fullName,
        role: role,
        requires_password_reset: true, // Force reset on login
        verification_status: role === 'student' ? 'none' : null
      })

    if (profileError) {
       return { error: 'User created but profile setup failed: ' + profileError.message }
    }

    // 4. Send the branded invitation email via Brevo
    const emailResult = await sendAdminInvitationEmail(email, fullName, tempPassword, role)
    
    if (!emailResult.success) {
      return { error: 'User created but invitation email failed: ' + emailResult.error }
    }
  }

  revalidatePath('/admin/users')
  return { success: true }
}
