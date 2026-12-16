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

export interface AdminStudentListItem {
  id: string
  full_name: string | null
  email: string
  phone: string | null
  role: string
  verification_status: string | null
  verification_feedback: string | null
  stipend_amount: number | null
  bank_details: Record<string, string> | null
  is_performance_requested: boolean | null
  performance_status: string | null
  scholarship_status: string | null
  school_name: string | null
  school_type: string | null
  current_class: string | null
  admission_year: number | null
  reg_no: string | null
  created_at: string | null
}

export interface SignedCandidateDocument {
  path: string
  signedUrl: string
}

export async function getAdminStudentsList(): Promise<AdminStudentListItem[]> {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('profiles')
    .select('*, student_biodata(*)')
    .eq('role', 'student')
    .order('admission_year', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(`Failed to fetch students: ${error.message}`)
  }

  return (data || []).map((row) => {
    const rawBiodata = (row as Record<string, unknown>).student_biodata
    const biodata = (Array.isArray(rawBiodata) ? rawBiodata[0] : rawBiodata) as Record<string, unknown> | null

    return {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      verification_status: row.verification_status,
      verification_feedback: row.verification_feedback,
      stipend_amount: row.stipend_amount,
      bank_details: row.bank_details,
      is_performance_requested: row.is_performance_requested,
      performance_status: row.performance_status,
      scholarship_status: row.scholarship_status,
      school_name: row.school_name || (biodata?.school_name as string | null) || null,
      school_type: row.school_type || (biodata?.school_type as string | null) || null,
      current_class: row.current_class || null,
      admission_year: row.admission_year ?? (biodata?.admission_year as number | null) ?? null,
      reg_no: (biodata?.reg_no as string | null) || null,
      created_at: row.created_at,
    }
  })
}

async function signCandidatePaths(paths: string[] | null | undefined): Promise<SignedCandidateDocument[]> {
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

export async function getAdminStudentDetail(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const [
    { data: profile, error: profileError },
    { data: biodata },
    { data: academics },
    { data: payments }
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', studentId).maybeSingle(),
    supabase.from('student_biodata').select('*').eq('user_id', studentId).maybeSingle(),
    supabase.from('performance_records').select('*').eq('student_id', studentId).order('created_at', { ascending: false }),
    supabase.from('stipend_disbursements').select('*').eq('student_id', studentId).order('payment_date', { ascending: false })
  ])

  if (profileError) {
    throw new Error(`Failed to fetch student profile: ${profileError.message}`)
  }

  if (!profile) return null

  let candidate: Record<string, unknown> | null = null
  if (profile.email) {
    const { data: candidateRow } = await supabase
      .from('scholarship_candidates')
      .select('*')
      .ilike('email', profile.email)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    candidate = candidateRow
  }

  const candidateDocPaths = Array.isArray(candidate?.documents_url)
    ? (candidate.documents_url as string[])
    : []
  const candidateDocs = await signCandidatePaths(candidateDocPaths).catch(() => [])

  const mergedStudent = {
    ...(biodata || {}),
    ...profile,
    reg_no: biodata?.reg_no || null,
    dob: biodata?.dob || (candidate?.dob as string | null) || null,
    gender: biodata?.gender || (candidate?.gender as string | null) || null,
    home_town: biodata?.home_town || (candidate?.home_town as string | null) || null,
    state: biodata?.state || (candidate?.state as string | null) || null,
    lga: biodata?.lga || (candidate?.lga as string | null) || null,
    contact_address: biodata?.contact_address || (candidate?.permanent_address as string | null) || null,
    guardian_name: biodata?.guardian_name || (candidate?.parent_guardian_name as string | null) || null,
    guardian_phone: biodata?.guardian_phone || (candidate?.parent_guardian_phone as string | null) || null,
    guardian_relationship: biodata?.guardian_relationship || (candidate?.guardian_relationship as string | null) || null,
    school_name: profile.school_name || biodata?.school_name || (candidate?.school_name as string | null) || null,
    school_type: profile.school_type || biodata?.school_type || (candidate?.school_type as string | null) || null,
    current_class: profile.current_class || (candidate?.current_class as string | null) || null,
    school_address: biodata?.school_address || (candidate?.school_address as string | null) || null,
    school_contact_number: biodata?.school_contact_number || (candidate?.school_contact_number as string | null) || null,
    phone: profile.phone || (candidate?.phone as string | null) || (candidate?.contact_number as string | null) || null,
  }

  return {
    student: mergedStudent,
    academicRecords: academics || [],
    disbursements: payments || [],
    candidateDocs,
  }
}

export async function getStudentVerificationDocuments(studentId: string): Promise<SignedCandidateDocument[]> {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('email')
    .eq('id', studentId)
    .maybeSingle()

  if (!profile?.email) return []

  const { data: candidate } = await supabase
    .from('scholarship_candidates')
    .select('documents_url')
    .ilike('email', profile.email)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  return signCandidatePaths(candidate?.documents_url)
}

async function updateScholarshipStatus(
  studentId: string,
  scholarshipStatus: 'active' | 'grace_period' | 'withdrawn',
  extraFields: Record<string, unknown> = {}
) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('profiles')
    .update({
      scholarship_status: scholarshipStatus,
      ...extraFields,
    })
    .eq('id', studentId)
    .select('id, email, full_name, scholarship_status')
    .single()

  if (error) {
    throw new Error(`Failed to update scholarship status: ${error.message}`)
  }

  let warning: string | undefined
  if (data?.email) {
    const { sendScholarshipStatusEmail } = await import('@/app/actions/email')
    const emailResult = await sendScholarshipStatusEmail(
      data.email,
      data.full_name || 'Scholar',
      scholarshipStatus
    )
    if (!emailResult.success) {
      warning = `Status updated, but notification email failed: ${emailResult.error || 'Email service error'}`
    }
  }

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard')
  return { success: true, data, warning }
}

export async function metExpectations(studentId: string) {
  return updateScholarshipStatus(studentId, 'active', {
    performance_status: 'verified',
    is_performance_requested: false,
  })
}

export async function withdrawScholarship(studentId: string) {
  return updateScholarshipStatus(studentId, 'withdrawn')
}

export async function grantGrace(studentId: string) {
  return updateScholarshipStatus(studentId, 'grace_period')
}

async function notifyPerformanceDecision(
  studentId: string,
  decision: 'verified' | 'rejected',
  feedback?: string
) {
  const supabase = createAdminClient()
  const { data: student } = await supabase
    .from('profiles')
    .select('email, full_name')
    .eq('id', studentId)
    .maybeSingle()

  if (!student?.email) return undefined

  const { sendPerformanceReviewEmail } = await import('@/app/actions/email')
  const emailResult = await sendPerformanceReviewEmail(
    student.email,
    student.full_name || 'Scholar',
    decision,
    feedback
  )

  if (!emailResult.success) {
    return `Review saved, but notification email failed: ${emailResult.error || 'Email service error'}`
  }
  return undefined
}

export async function verifyAcademicRecord(recordId: string, studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error: recordError } = await supabase
    .from('performance_records')
    .update({ status: 'verified' })
    .eq('id', recordId)
    .eq('student_id', studentId)

  if (recordError) throw new Error('Failed to verify record')

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      performance_status: 'verified',
      is_performance_requested: false
    })
    .eq('id', studentId)

  if (profileError) throw new Error('Record verified, but failed to update student status')

  const warning = await notifyPerformanceDecision(studentId, 'verified')

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/performance')
  return { success: true, warning }
}

export async function rejectAcademicRecord(recordId: string, studentId: string, feedback?: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error: recordError } = await supabase
    .from('performance_records')
    .update({ status: 'rejected' })
    .eq('id', recordId)
    .eq('student_id', studentId)

  if (recordError) throw new Error('Failed to reject record')

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      performance_status: 'requested',
      is_performance_requested: true
    })
    .eq('id', studentId)

  if (profileError) throw new Error('Record rejected, but failed to update student status')

  const warning = await notifyPerformanceDecision(studentId, 'rejected', feedback)

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/performance')
  return { success: true, warning }
}

export async function verifyPerformance(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data: latestRecord } = await supabase
    .from('performance_records')
    .select('id')
    .eq('student_id', studentId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (latestRecord?.id) {
    return verifyAcademicRecord(latestRecord.id, studentId)
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      performance_status: 'verified',
      is_performance_requested: false
    })
    .eq('id', studentId)

  if (error) throw new Error('Verification failed')

  const warning = await notifyPerformanceDecision(studentId, 'verified')

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/performance')
  return { success: true, warning }
}

export async function rejectPerformance(studentId: string, feedback?: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data: latestRecord } = await supabase
    .from('performance_records')
    .select('id')
    .eq('student_id', studentId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (latestRecord?.id) {
    return rejectAcademicRecord(latestRecord.id, studentId, feedback)
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      performance_status: 'requested',
      is_performance_requested: true
    })
    .eq('id', studentId)

  if (error) throw new Error('Rejection failed')

  const warning = await notifyPerformanceDecision(studentId, 'rejected', feedback)

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/performance')
  return { success: true, warning }
}

export async function updateStipendAmount(studentId: string, amount: number) {
  await ensureAdmin()
  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error('Stipend amount must be zero or a positive number')
  }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from('profiles')
    .update({ stipend_amount: amount })
    .eq('id', studentId)

  if (error) throw new Error(`Failed to update stipend amount: ${error.message}`)

  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard')
  return { success: true }
}

export async function disburseStipend(
  studentId: string,
  amount: number,
  term: string,
  session: string,
  reference?: string
) {
  await ensureAdmin()
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Disbursement amount must be greater than zero')
  }
  if (!term.trim() || !session.trim()) {
    throw new Error('Term/Semester and academic session are required')
  }

  const supabase = createAdminClient()
  const { error } = await supabase
    .from('stipend_disbursements')
    .insert({
      student_id: studentId,
      amount,
      term: term.trim(),
      session: session.trim(),
      reference: reference?.trim() || null,
      status: 'disbursed'
    })

  if (error) throw new Error(`Disbursement failed: ${error.message}`)

  const { data: student } = await supabase
    .from('profiles')
    .select('email, full_name')
    .eq('id', studentId)
    .maybeSingle()

  let warning: string | undefined
  if (student?.email) {
    const { sendPaymentNotificationEmail } = await import('@/app/actions/email')
    const emailResult = await sendPaymentNotificationEmail(
      student.email,
      student.full_name || 'Scholar',
      amount,
      term.trim(),
      session.trim()
    )
    if (!emailResult.success) {
      warning = `Disbursement recorded, but notification email failed: ${emailResult.error || 'Email service error'}`
    }
  }

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/financials')
  return { success: true, warning }
}

export async function requestStudentPerformance(studentId: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { data: student, error } = await supabase
    .from('profiles')
    .update({
      is_performance_requested: true,
      performance_status: 'requested'
    })
    .eq('id', studentId)
    .select('email, full_name')
    .single()

  if (error) {
    throw new Error('Failed to request performance')
  }

  let warning: string | undefined
  if (student?.email) {
    const { sendPerformanceRequestEmail } = await import('@/app/actions/email')
    const emailResult = await sendPerformanceRequestEmail(student.email, student.full_name || 'Scholar')
    if (!emailResult.success) {
      warning = `Performance marked as requested, but email failed: ${emailResult.error || 'Email service error'}`
    }
  }

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/performance')
  return { success: true, warning }
}

export async function bulkRequestStudentPerformance(studentIds: string[]) {
  await ensureAdmin()
  const uniqueIds = [...new Set(studentIds.filter(Boolean))]
  if (uniqueIds.length === 0) {
    throw new Error('Select at least one scholar')
  }

  const supabase = createAdminClient()
  const { data: students, error } = await supabase
    .from('profiles')
    .update({
      is_performance_requested: true,
      performance_status: 'requested'
    })
    .in('id', uniqueIds)
    .select('id, email, full_name')

  if (error) {
    throw new Error(`Bulk request failed: ${error.message}`)
  }

  const { sendPerformanceRequestEmail } = await import('@/app/actions/email')
  const emailResults = await Promise.allSettled(
    (students || [])
      .filter((s) => Boolean(s.email))
      .map((s) => sendPerformanceRequestEmail(s.email, s.full_name || 'Scholar'))
  )

  const emailFailures = emailResults.filter(
    (r) => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.success)
  ).length

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/performance')
  return {
    success: true,
    count: students?.length || uniqueIds.length,
    emailFailures
  }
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

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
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

  revalidatePath('/admin')
  revalidatePath('/admin/students')
  revalidatePath(`/admin/students/${studentId}`)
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

export async function updateCandidateStatus(candidateId: string, status: string) {
  await ensureAdmin()
  const supabase = createAdminClient()

  const { error } = await supabase
    .from('scholarship_candidates')
    .update({ status })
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
