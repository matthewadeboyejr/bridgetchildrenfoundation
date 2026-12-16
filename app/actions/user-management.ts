'use server'

import { createAdminClient } from '@/utils/supabase/admin'
import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { sendAdminInvitationEmail, sendAdminPasswordResetEmail } from './email'

async function ensureAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') throw new Error('Permission denied: Administrator role required')
}

function generateTempPassword() {
  const array = new Uint8Array(12)
  crypto.getRandomValues(array)
  return Buffer.from(array).toString('base64').replace(/[+/=]/g, '') + 'A1!'
}

async function issueTempPasswordAndFlag(userId: string) {
  const supabaseAdmin = createAdminClient()

  const { data: profile, error: fetchError } = await supabaseAdmin
    .from('profiles')
    .select('id, email, full_name, role')
    .eq('id', userId)
    .single()

  if (fetchError || !profile || !profile.email) {
    return { error: 'User profile not found' as const }
  }

  const tempPassword = generateTempPassword()

  const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    password: tempPassword,
    email_confirm: true,
  })

  if (authError) {
    return { error: `Failed to update user credentials: ${authError.message}` }
  }

  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .update({
      requires_password_reset: true,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId)

  if (profileError) {
    return { error: `Credentials updated, but failed to set reset flag: ${profileError.message}` }
  }

  return { profile, tempPassword }
}

export async function inviteUser(formData: FormData) {
  await ensureAdmin()

  const email = (formData.get('email') as string)?.trim().toLowerCase()
  const fullName = (formData.get('full_name') as string)?.trim()
  const role = (formData.get('role') as string) || 'student'

  if (!email || !fullName) {
    return { error: 'Email and Full Name are required' }
  }

  if (role !== 'admin' && role !== 'student') {
    return { error: 'Invalid role selected. Must be admin or student.' }
  }

  const supabaseAdmin = createAdminClient()

  // 1. Generate a cryptographically secure temporary password
  const tempPassword = generateTempPassword()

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
        verification_status: role === 'student' ? 'pending' : null
      })

    if (profileError) {
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      return { error: 'Failed to provision user profile: ' + profileError.message }
    }

    // 4. Send the branded invitation email via Brevo
    const emailResult = await sendAdminInvitationEmail(email, fullName, tempPassword, role)

    if (!emailResult.success) {
      return {
        success: true,
        warning: 'User created, but invitation email failed: ' + (emailResult.error || 'Email service error'),
        tempPassword,
        email,
      }
    }
  }

  revalidatePath('/admin/users')
  return { success: true }
}

export async function resendUserInvite(userId: string) {
  await ensureAdmin()

  const issued = await issueTempPasswordAndFlag(userId)
  if ('error' in issued) {
    return { error: issued.error }
  }

  const { profile, tempPassword } = issued
  const emailResult = await sendAdminInvitationEmail(
    profile.email,
    profile.full_name || 'Member',
    tempPassword,
    profile.role || 'student'
  )

  if (!emailResult.success) {
    return {
      success: true,
      warning: 'Temporary password rotated, but invitation email failed: ' + (emailResult.error || 'Email service error'),
      tempPassword,
      email: profile.email,
    }
  }

  revalidatePath('/admin/users')
  return { success: true }
}

export async function resetUserPassword(userId: string) {
  await ensureAdmin()

  const issued = await issueTempPasswordAndFlag(userId)
  if ('error' in issued) {
    return { error: issued.error }
  }

  const { profile, tempPassword } = issued
  const emailResult = await sendAdminPasswordResetEmail(
    profile.email,
    profile.full_name || 'Member',
    tempPassword
  )

  if (!emailResult.success) {
    return {
      success: true,
      warning: 'Password reset, but notification email failed: ' + (emailResult.error || 'Email service error'),
      tempPassword,
      email: profile.email,
    }
  }

  revalidatePath('/admin/users')
  return { success: true }
}
