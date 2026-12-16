'use server'

import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { revalidatePath } from 'next/cache'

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

async function generateRegNo(schoolType: string) {
  const supabase = createAdminClient()
  const year = new Date().getFullYear().toString()
  const prefix = schoolType?.toLowerCase() === 'university' ? 'BFUN' : 'BFSC'

  let attempts = 0
  while (attempts < 5) {
    const randomDigits = Math.floor(1000 + Math.random() * 9000).toString()
    const regNo = `${prefix}${year}${randomDigits}`

    // Check uniqueness across existing students
    const { data } = await supabase
      .from('student_biodata')
      .select('reg_no')
      .eq('reg_no', regNo)
      .maybeSingle()

    if (!data) return regNo
    attempts++
  }
  // Fallback if we're extremely unlucky with collisions
  return `${prefix}${year}${Math.floor(100000 + Math.random() * 900000)}`
}

export async function approveCandidateToStudent(candidateId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  // 1. Fetch candidate details
  const { data: candidate, error: fetchError } = await supabase
    .from('scholarship_candidates')
    .select('*')
    .eq('id', candidateId)
    .single()

  if (fetchError || !candidate) {
    throw new Error('Failed to find candidate record')
  }

  if (!candidate.email) {
    throw new Error('Candidate must have an email address to create an account')
  }

  // 2. Generate Registration Number
  const regNo = await generateRegNo(candidate.school_type)

  // 3. Generate cryptographically secure temporary password
  const array = new Uint8Array(12)
  crypto.getRandomValues(array)
  const tempPassword = Buffer.from(array).toString('base64').replace(/[+/=]/g, '') + 'A1!'

  // 4. Create Auth User
  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email: candidate.email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: { full_name: candidate.full_name }
  })

  if (authError) {
    if (authError.message.includes('already exists')) {
      throw new Error('An account with this email already exists.')
    }
    throw new Error(`Failed to create account: ${authError.message}`)
  }

  const userId = authUser.user.id
  const currentYear = new Date().getFullYear()

  // 5. Update/Upsert Profile (Identity/Role)
  const { error: profileError } = await supabase
    .from('profiles')
    .upsert({
      id: userId,
      role: 'student',
      full_name: candidate.full_name,
      email: candidate.email,
      admission_year: currentYear,
      requires_password_reset: true,
      phone: candidate.phone || candidate.contact_number,
      school_name: candidate.school_name,
      school_type: candidate.school_type,
      current_class: candidate.current_class,
      updated_at: new Date().toISOString()
    }, { onConflict: 'id' })

  if (profileError) {
    console.error('Profile upsert error:', profileError)
    await supabase.auth.admin.deleteUser(userId)
    throw new Error(`Failed to initialize student profile: ${profileError.message}`)
  }

  // Initialize Biodata (Personal/Guardian/School)
  const { error: biodataError } = await supabase
    .from('student_biodata')
    .upsert({
      user_id: userId,
      reg_no: regNo,
      dob: candidate.dob || null,
      home_town: candidate.home_town || null,
      state: candidate.state || null,
      lga: candidate.lga || null,
      contact_address: candidate.permanent_address || null,
      gender: candidate.gender || null,
      guardian_name: candidate.parent_guardian_name || null,
      guardian_phone: candidate.parent_guardian_phone || null,
      guardian_relationship: candidate.guardian_relationship || null,
      school_name: candidate.school_name || null,
      school_type: candidate.school_type || null,
      admission_year: currentYear,
      school_address: candidate.school_address || null,
      school_contact_number: candidate.school_contact_number || null,
    }, { onConflict: 'user_id' })

  if (biodataError) {
    console.error('Biodata init error:', biodataError)
    await supabase.auth.admin.deleteUser(userId)
    throw new Error(`Failed to initialize student biodata: ${biodataError.message}`)
  }

  // 5. Update Candidate Status
  const { error: statusError } = await supabase
    .from('scholarship_candidates')
    .update({ status: 'meets_expectations' })
    .eq('id', candidateId)

  if (statusError) {
    throw new Error(`Account created, but failed to update candidate status: ${statusError.message}`)
  }

  // 6. Send Welcome Email with Password
  const { sendStatusUpdateEmail } = await import('@/app/actions/email')
  const emailResult = await sendStatusUpdateEmail(candidate.email, candidate.full_name, 'meets_expectations', tempPassword)

  if (!emailResult.success) {
    return {
      success: true,
      tempPassword,
      warning: `Account created, but the welcome email failed: ${emailResult.error}.`
    }
  }

  revalidatePath('/admin/candidates')
  revalidatePath('/admin/students')

  return { success: true, tempPassword }
}

export async function metExpectations(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()
  console.log('metExpectations called for:', studentId)

  const { data, error } = await supabase
    .from('profiles')
    .update({
      performance_status: 'verified',
      scholarship_status: 'active'
    })
    .eq('id', studentId)
    .select()

  if (error) {
    console.error('metExpectations error:', error)
    throw new Error(`Action failed: ${error.message}`)
  }

  console.log('metExpectations success:', data)
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/admin/students')
  return { success: true, data }
}

export async function withdrawScholarship(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()
  console.log('withdrawScholarship called for:', studentId)

  const { data, error } = await supabase
    .from('profiles')
    .update({
      scholarship_status: 'withdrawn'
    })
    .eq('id', studentId)
    .select()

  if (error) {
    console.error('withdrawScholarship error:', error)
    throw new Error(`Action failed: ${error.message}`)
  }

  console.log('withdrawScholarship success:', data)
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/admin/students')
  return { success: true, data }
}

export async function grantGrace(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()
  console.log('grantGrace called for:', studentId)

  const { data, error } = await supabase
    .from('profiles')
    .update({
      scholarship_status: 'grace_period'
    })
    .eq('id', studentId)
    .select()

  if (error) {
    console.error('grantGrace error:', error)
    throw new Error(`Action failed: ${error.message}`)
  }

  console.log('grantGrace success:', data)
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/admin/students')
  return { success: true, data }
}

export async function verifyAcademicRecord(recordId: string, studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  // 1. Verify the specific record
  const { error: recordError } = await supabase
    .from('performance_records')
    .update({ status: 'verified' })
    .eq('id', recordId)

  if (recordError) throw new Error('Failed to verify record')

  // 2. Update overall profile status to 'verified'
  await supabase
    .from('profiles')
    .update({
      performance_status: 'verified',
      is_performance_requested: false
    })
    .eq('id', studentId)

  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard/performance')
  return { success: true }
}

export async function rejectAcademicRecord(recordId: string, studentId: string, feedback?: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  // 1. Reject the specific record
  const { error: recordError } = await supabase
    .from('performance_records')
    .update({ status: 'rejected' })
    .eq('id', recordId)

  if (recordError) throw new Error('Failed to reject record')

  // 2. Re-request performance in profile
  await supabase
    .from('profiles')
    .update({
      performance_status: 'requested',
      is_performance_requested: true
    })
    .eq('id', studentId)

  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard/performance')
  return { success: true }
}

export async function verifyPerformance(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('profiles')
    .update({ performance_status: 'verified' })
    .eq('id', studentId)

  if (error) throw new Error('Verification failed')
  revalidatePath('/admin/students')
  return { success: true }
}

export async function rejectPerformance(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('profiles')
    .update({
      performance_status: 'requested',
      is_performance_requested: true
    })
    .eq('id', studentId)

  if (error) throw new Error('Rejection failed')
  revalidatePath('/admin/students')
  return { success: true }
}

export async function updateStipendAmount(studentId: string, amount: number) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('profiles')
    .update({ stipend_amount: amount })
    .eq('id', studentId)

  if (error) throw error
  revalidatePath(`/admin/students/${studentId}`)
  return { success: true }
}

export async function disburseStipend(studentId: string, amount: number, term: string, session: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('stipend_disbursements')
    .insert({
      student_id: studentId,
      amount: amount,
      term: term,
      session: session,
      status: 'disbursed'
    })

  if (error) throw error

  // Send Notification Email
  const { data: student } = await supabase
    .from('profiles')
    .select('email, full_name')
    .eq('id', studentId)
    .single()

  if (student) {
    const { sendPaymentNotificationEmail } = await import('@/app/actions/email')
    await sendPaymentNotificationEmail(student.email, student.full_name, amount, term, session)
  }

  revalidatePath(`/admin/students/${studentId}`)
  return { success: true }
}

export async function requestStudentPerformance(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('profiles')
    .update({
      is_performance_requested: true,
      performance_status: 'requested'
    })
    .eq('id', studentId)

  if (error) {
    throw new Error('Failed to request performance')
  }

  revalidatePath('/admin/students')
  return { success: true }
}

export async function verifyStudent(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('profiles')
    .update({
      verification_status: 'verified',
      verification_feedback: null
    })
    .eq('id', studentId)

  if (error) {
    throw new Error('Verification failed')
  }

  revalidatePath('/admin/students')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function rejectVerification(studentId: string, feedback: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('profiles')
    .update({
      verification_status: 'rejected',
      verification_feedback: feedback
    })
    .eq('id', studentId)

  if (error) {
    throw new Error('Rejection failed')
  }

  revalidatePath('/admin/students')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function getStudentOnboardingData(email: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data: candidate, error } = await supabase
    .from('scholarship_candidates')
    .select('*')
    .ilike('email', email)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('Error fetching onboarding data:', error)
    return null
  }

  return candidate
}

export async function getStudentSelfOnboardingData() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data: profile } = await supabase
    .from('profiles')
    .select('email')
    .eq('id', user.id)
    .single()

  if (!profile?.email) return null

  const adminSupabase = createAdminClient()
  const { data: candidate } = await adminSupabase
    .from('scholarship_candidates')
    .select('*')
    .ilike('email', profile.email)
    .maybeSingle()

  return candidate
}

export async function updateCandidateStatus(candidateId: string, status: string, feedback?: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('scholarship_candidates')
    .update({
      status,
      // We don't have a feedback column yet, but we could add it if needed
    })
    .eq('id', candidateId)

  if (error) throw error
  revalidatePath('/admin/candidates')
  return { success: true }
}

async function buildInviteLink(inviteToken: string) {
  const { headers } = await import('next/headers')
  const host = (await headers()).get('host')
  const protocol = host?.includes('localhost') ? 'http' : 'https'
  return `${protocol}://${host}/onboard/${inviteToken}`
}

export async function inviteCandidate(email: string, fullName?: string | null) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const cleanFullName = fullName?.trim() ? fullName.trim() : null

  // 1. Create candidate record
  const { data: candidate, error } = await supabase
    .from('scholarship_candidates')
    .insert({
      email: email.trim().toLowerCase(),
      full_name: cleanFullName,
      status: 'invited'
    })
    .select()
    .single()

  if (error) {
    if (error.message.includes('unique')) {
      throw new Error('A candidate with this email already exists.')
    }
    throw new Error(`Failed to create candidate: ${error.message}`)
  }

  // 2. Construct invite link and send email
  const inviteLink = await buildInviteLink(candidate.invite_token)
  const { sendInviteEmail } = await import('@/app/actions/email')
  const emailResult = await sendInviteEmail(email, cleanFullName, inviteLink)

  if (!emailResult.success) {
    return {
      success: true,
      warning: 'Candidate record created, but invitation email failed to send. Link: ' + inviteLink
    }
  }

  revalidatePath('/admin/candidates')
  return { success: true }
}

export async function reinviteCandidate(candidateId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data: candidate, error: fetchError } = await supabase
    .from('scholarship_candidates')
    .select('id, email, full_name, status, invite_token')
    .eq('id', candidateId)
    .single()

  if (fetchError || !candidate) {
    throw new Error('Candidate record not found')
  }

  if (!candidate.email) {
    throw new Error('Candidate must have an email address to send an invitation')
  }

  if (candidate.status === 'meets_expectations') {
    throw new Error('Cannot re-invite an already approved candidate.')
  }

  // Keep existing token when already invited; rotate token and reset status otherwise
  const isResend = candidate.status === 'invited' && Boolean(candidate.invite_token)
  const inviteToken = isResend ? candidate.invite_token : crypto.randomUUID()

  if (!isResend) {
    const { error: updateError } = await supabase
      .from('scholarship_candidates')
      .update({
        status: 'invited',
        invite_token: inviteToken,
      })
      .eq('id', candidateId)

    if (updateError) {
      throw new Error(`Failed to reset candidate invitation: ${updateError.message}`)
    }
  }

  const inviteLink = await buildInviteLink(inviteToken)
  const { sendInviteEmail } = await import('@/app/actions/email')
  const emailResult = await sendInviteEmail(candidate.email, candidate.full_name, inviteLink)

  if (!emailResult.success) {
    return {
      success: true,
      warning: 'Invitation updated, but email failed to send. Link: ' + inviteLink
    }
  }

  revalidatePath('/admin/candidates')
  return { success: true }
}

export async function getCandidateDocumentSignedUrls(paths: string[]) {
  await ensureAdmin()
  if (!paths || paths.length === 0) return []

  const supabase = createAdminClient()
  const storagePaths = paths.filter((p) => p && !p.startsWith('http'))

  const signedMap = new Map<string, string>()
  if (storagePaths.length > 0) {
    const { data, error } = await supabase.storage
      .from('candidate_documents')
      .createSignedUrls(storagePaths, 3600)

    if (error) {
      console.error('Error creating signed URLs:', error)
      throw new Error('Failed to generate document access URLs')
    }

    for (const item of data || []) {
      if (item.path && item.signedUrl) {
        signedMap.set(item.path, item.signedUrl)
      }
    }
  }

  return paths.map((path) => ({
    path,
    signedUrl: path.startsWith('http') ? path : (signedMap.get(path) || '')
  }))
}
