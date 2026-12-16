'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User,
  FileText,
  GraduationCap,
  DollarSign,
  ChevronLeft,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Eye,
  TrendingUp,
  CreditCard,
  Plus,
  Save,
  Info,
  XCircle,
  Clock,
  Users,
  ExternalLink,
  Send,
  Building2,
  X
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { cn } from '@/lib/utils'
import {
  type SignedCandidateDocument,
  getAdminStudentDetail,
  updateStipendAmount,
  disburseStipend,
  metExpectations,
  withdrawScholarship,
  grantGrace,
  verifyAcademicRecord,
  rejectAcademicRecord,
  requestStudentPerformance
} from '@/app/actions/admin'

interface CourseItem {
  code: string
  title: string
  grade: string
}

interface AcademicRecord {
  id: string
  level: string
  term: string | null
  session: string | null
  gpa: number | null
  status: string | null
  courses?: CourseItem[] | null
  documents_url?: string[] | null
  created_at: string
}

interface DisbursementRecord {
  id: string
  amount: number
  term: string
  session: string
  status: string
  reference?: string | null
  payment_date: string
}

interface StudentProfileDetail {
  id: string
  full_name: string | null
  email: string
  phone: string | null
  admission_year: number | null
  scholarship_status: string | null
  verification_status: string | null
  performance_status: string | null
  is_performance_requested: boolean | null
  stipend_amount: number | null
  bank_details?: {
    accountName?: string
    accountNumber?: string
    bankName?: string
  } | null
  reg_no: string | null
  dob: string | null
  gender: string | null
  home_town: string | null
  state: string | null
  lga: string | null
  contact_address: string | null
  guardian_name: string | null
  guardian_phone: string | null
  guardian_relationship: string | null
  school_name: string | null
  school_type: string | null
  current_class: string | null
  school_address: string | null
  school_contact_number: string | null
  created_at: string
}

export interface StudentDetailPayload {
  student: StudentProfileDetail
  academicRecords: AcademicRecord[]
  disbursements: DisbursementRecord[]
  candidateDocs: SignedCandidateDocument[]
}

interface StudentDetailClientProps {
  studentId: string
  initialData: StudentDetailPayload
}

function getDefaultAcademicSession() {
  const now = new Date()
  const year = now.getFullYear()
  return now.getMonth() >= 8 ? `${year}/${year + 1}` : `${year - 1}/${year}`
}

export default function StudentDetailClient({ studentId, initialData }: StudentDetailClientProps) {
  const router = useRouter()
  const [data, setData] = useState<StudentDetailPayload>(initialData)
  const [activeTab, setActiveTab] = useState<'overview' | 'biodata' | 'performance' | 'financials'>('overview')
  const [isSaving, setIsSaving] = useState(false)

  const { student, academicRecords, disbursements, candidateDocs } = data
  const isUniversity = student.school_type?.toLowerCase() === 'university'

  // Stipend & Disbursement State
  const [stipendInput, setStipendInput] = useState<string>(student.stipend_amount?.toString() || '0')
  const [showDisburseModal, setShowDisburseModal] = useState(false)
  const [disburseAmount, setDisburseAmount] = useState<string>(student.stipend_amount?.toString() || '0')
  const [disburseTerm, setDisburseTerm] = useState<string>(isUniversity ? 'Semester 1' : 'Term 1')
  const [disburseSession, setDisburseSession] = useState<string>(getDefaultAcademicSession)
  const [disburseReference, setDisburseReference] = useState<string>('')

  // Reject Academic Record Modal State
  const [rejectRecordTarget, setRejectRecordTarget] = useState<AcademicRecord | null>(null)
  const [rejectFeedback, setRejectFeedback] = useState('')

  // Confirm Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean
    title: string
    description: string
    onConfirm: () => Promise<void> | void
    type: 'info' | 'danger' | 'success'
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {},
    type: 'info'
  })

  useEffect(() => {
    setData(initialData)
    setStipendInput(initialData.student.stipend_amount?.toString() || '0')
    setDisburseAmount(initialData.student.stipend_amount?.toString() || '0')
  }, [initialData])

  const refreshData = async () => {
    const fresh = await getAdminStudentDetail(studentId)
    if (fresh) {
      setData(fresh)
      setStipendInput(fresh.student.stipend_amount?.toString() || '0')
      setDisburseAmount(fresh.student.stipend_amount?.toString() || '0')
    }
    router.refresh()
  }

  const handleStatusAction = async (action: 'met' | 'withdraw' | 'grace') => {
    setIsSaving(true)
    try {
      const result =
        action === 'met'
          ? await metExpectations(studentId)
          : action === 'withdraw'
            ? await withdrawScholarship(studentId)
            : await grantGrace(studentId)

      if (result.warning) {
        toast.warning(result.warning)
      } else {
        toast.success('Scholarship status updated successfully')
      }
      setConfirmModal((prev) => ({ ...prev, isOpen: false }))
      await refreshData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Status update failed')
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdateStipend = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Number(stipendInput)
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast.error('Please enter a valid non-negative stipend amount')
      return
    }

    setIsSaving(true)
    try {
      await updateStipendAmount(studentId, parsed)
      toast.success('Monthly stipend amount updated')
      await refreshData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to update stipend amount')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDisburse = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Number(disburseAmount)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error('Disbursement amount must be greater than zero')
      return
    }

    setIsSaving(true)
    try {
      const result = await disburseStipend(
        studentId,
        parsed,
        disburseTerm,
        disburseSession,
        disburseReference
      )
      if (result.warning) {
        toast.warning(result.warning)
      } else {
        toast.success('Stipend disbursement recorded and student notified')
      }
      setShowDisburseModal(false)
      setDisburseReference('')
      await refreshData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Disbursement failed')
    } finally {
      setIsSaving(false)
    }
  }

  const handleRequestPerformance = async () => {
    setIsSaving(true)
    try {
      const result = await requestStudentPerformance(studentId)
      if (result.warning) {
        toast.warning(result.warning)
      } else {
        toast.success('Performance update request sent to student')
      }
      setConfirmModal((prev) => ({ ...prev, isOpen: false }))
      await refreshData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to request performance')
    } finally {
      setIsSaving(false)
    }
  }

  const handleRejectRecordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rejectRecordTarget) return
    setIsSaving(true)
    try {
      const result = await rejectAcademicRecord(rejectRecordTarget.id, student.id, rejectFeedback)
      if (result.warning) {
        toast.warning(result.warning)
      } else {
        toast.success('Record rejected and re-submission requested')
      }
      setRejectRecordTarget(null)
      setRejectFeedback('')
      await refreshData()
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Failed to reject record')
    } finally {
      setIsSaving(false)
    }
  }

  const totalDisbursed = disbursements.reduce((sum, p) => sum + Number(p.amount || 0), 0)
  const hasBankDetails = Boolean(student.bank_details?.accountNumber && student.bank_details?.bankName)

  const tabs: { id: 'overview' | 'biodata' | 'performance' | 'financials'; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'biodata', label: 'Bio Data', icon: Info },
    { id: 'performance', label: 'Performance', icon: GraduationCap },
    { id: 'financials', label: 'Financials', icon: DollarSign }
  ]

  return (
    <div className="space-y-8 pb-24">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/students"
            className="p-3 bg-white border border-primary-100 rounded-2xl text-primary-400 hover:text-primary-800 transition-all shadow-sm"
          >
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-black text-primary-900 uppercase tracking-tight italic">
                {student.full_name || 'Scholar Profile'}
              </h1>
              <span
                className={cn(
                  'px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border',
                  student.scholarship_status === 'withdrawn'
                    ? 'bg-red-50 text-red-600 border-red-100'
                    : student.scholarship_status === 'grace_period'
                      ? 'bg-amber-50 text-amber-600 border-amber-100'
                      : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                )}
              >
                {(student.scholarship_status || 'active').replace('_', ' ')}
              </span>
            </div>
            <p className="text-xs text-primary-700/50 font-bold uppercase tracking-widest mt-1">
              {student.school_name || 'Institution N/A'} • {student.current_class || 'Class N/A'}
              {student.reg_no ? ` • ${student.reg_no}` : ''}
            </p>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              setConfirmModal({
                isOpen: true,
                title: 'Met Expectations',
                description: `Mark ${student.full_name || student.email}'s performance as verified and set scholarship status to active?`,
                type: 'success',
                onConfirm: () => handleStatusAction('met')
              })
            }
            disabled={isSaving}
            className="flex-1 sm:flex-none justify-center px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-900/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <ShieldCheck size={16} /> Met Expectations
          </button>
          <button
            type="button"
            onClick={() =>
              setConfirmModal({
                isOpen: true,
                title: 'Grant Grace Period',
                description: `Place ${student.full_name || student.email} on a scholarship grace period and notify them via email?`,
                type: 'info',
                onConfirm: () => handleStatusAction('grace')
              })
            }
            disabled={isSaving}
            className="flex-1 sm:flex-none justify-center px-5 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-amber-900/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <Clock size={16} /> Grant Grace
          </button>
          <button
            type="button"
            onClick={() =>
              setConfirmModal({
                isOpen: true,
                title: 'Withdraw Scholarship',
                description: `Withdraw the scholarship for ${student.full_name || student.email}? They will be notified by email.`,
                type: 'danger',
                onConfirm: () => handleStatusAction('withdraw')
              })
            }
            disabled={isSaving}
            className="flex-1 sm:flex-none justify-center px-5 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-red-900/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <XCircle size={16} /> Withdraw
          </button>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap gap-2 p-1.5 bg-white border border-primary-100 rounded-2xl w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-5 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all',
                isActive ? 'bg-primary-800 text-white shadow-lg shadow-primary-900/20' : 'text-primary-700/50 hover:bg-primary-50'
              )}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Basic Info Card */}
              <div className="md:col-span-2 bg-white border border-primary-100 rounded-[2.5rem] p-8 md:p-10 space-y-8">
                <div className="flex items-center gap-4 border-b border-primary-50 pb-6">
                  <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-800 shadow-sm">
                    <User size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-primary-900 uppercase tracking-tight italic">Basic Profile</h3>
                    <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">Core account identity</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Full Legal Name</p>
                    <p className="text-sm font-bold text-primary-900">{student.full_name || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Email Address</p>
                    <p className="text-sm font-bold text-primary-900">{student.email}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Phone Number</p>
                    <p className="text-sm font-bold text-primary-900">{student.phone || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Admission Year</p>
                    <p className="text-sm font-bold text-primary-900">{student.admission_year || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Registration No.</p>
                    <p className="text-sm font-bold text-primary-900 uppercase">{student.reg_no || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Verification Status</p>
                    <p className="text-sm font-bold text-primary-900 uppercase">{student.verification_status || 'Pending'}</p>
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="space-y-6">
                <div className="bg-primary-800 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-primary-900/30 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-500" />
                  <div className="relative z-10">
                    <DollarSign className="mb-4 text-primary-300" size={32} />
                    <p className="text-xs font-black uppercase tracking-widest text-primary-200 mb-1">Monthly Stipend</p>
                    <h3 className="text-4xl font-black italic">₦{(student.stipend_amount ?? 0).toLocaleString()}</h3>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-primary-200/80 mt-3">
                      Total Disbursed: ₦{totalDisbursed.toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-primary-100 rounded-[2.5rem] p-8 space-y-4">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="text-primary-800" size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary-700/50">Account Summary</span>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-primary-50 rounded-2xl border border-primary-100">
                    <p className="text-xs font-bold text-primary-900 uppercase tracking-tight">Active Since</p>
                    <p className="text-xs font-black text-primary-800">{new Date(student.created_at).getFullYear()}</p>
                  </div>
                  <div className="flex items-center justify-between p-4 bg-primary-50 rounded-2xl border border-primary-100">
                    <p className="text-xs font-bold text-primary-900 uppercase tracking-tight">Bank Account</p>
                    <p className={cn('text-xs font-black uppercase', hasBankDetails ? 'text-emerald-600' : 'text-amber-600')}>
                      {hasBankDetails ? 'Configured' : 'Missing'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Onboarding Documents */}
            <div className="bg-white border border-primary-100 rounded-[2.5rem] p-8 md:p-10 space-y-6">
              <div className="flex items-center gap-4 border-b border-primary-50 pb-6">
                <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-800 shadow-sm">
                  <FileText size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-primary-900 uppercase tracking-tight italic">Onboarding Documents</h3>
                  <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">
                    Signed private access links (valid 1 hour)
                  </p>
                </div>
              </div>

              {candidateDocs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {candidateDocs.map((doc, idx) => {
                    const isPdf = doc.path.split('?')[0].toLowerCase().endsWith('.pdf')
                    return (
                      <div
                        key={doc.path}
                        className="group relative bg-primary-50/40 rounded-3xl border border-primary-100 overflow-hidden h-52 flex flex-col items-center justify-center"
                      >
                        <div className="absolute top-3 left-3 z-10 px-3 py-1 bg-primary-900/80 text-white rounded-lg text-[10px] font-black uppercase tracking-widest">
                          {isPdf ? 'PDF' : 'IMAGE'} • {idx + 1}
                        </div>
                        {isPdf || !doc.signedUrl ? (
                          <FileText size={44} className="text-primary-300" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={doc.signedUrl} alt={`Onboarding document ${idx + 1}`} className="w-full h-full object-contain p-4" />
                        )}
                        {doc.signedUrl && (
                          <a
                            href={doc.signedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute bottom-3 right-3 px-4 py-2 bg-primary-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-lg hover:bg-primary-900 transition-all"
                          >
                            Open <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-xs font-medium text-primary-700/50 italic">No onboarding documents attached for this scholar.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'biodata' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="bg-white border border-primary-100 rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 space-y-8 shadow-sm">
                <div className="flex items-center gap-4 border-b border-primary-50 pb-6">
                  <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-800 shadow-sm shrink-0">
                    <User size={24} />
                  </div>
                  <h3 className="text-xl font-black text-primary-900 uppercase tracking-tight italic">Personal Information</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Reg No</p>
                    <p className="text-sm font-bold text-primary-900 uppercase tracking-tight">{student.reg_no || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Date of Birth</p>
                    <p className="text-sm font-bold text-primary-900">{student.dob || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Gender</p>
                    <p className="text-sm font-bold text-primary-900">{student.gender || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Home Town</p>
                    <p className="text-sm font-bold text-primary-900">{student.home_town || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">State of Origin</p>
                    <p className="text-sm font-bold text-primary-900">{student.state || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">LGA / City</p>
                    <p className="text-sm font-bold text-primary-900">{student.lga || 'N/A'}</p>
                  </div>

                  <div className="sm:col-span-2 space-y-1 pt-4 border-t border-primary-50">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Residential Address</p>
                    <p className="text-sm font-bold text-primary-900 leading-relaxed">{student.contact_address || 'N/A'}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-primary-100 rounded-[2.5rem] p-10 space-y-8 shadow-sm">
                <div className="flex items-center gap-4 border-b border-primary-50 pb-6">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600 shadow-sm">
                    <Users size={24} />
                  </div>
                  <h3 className="text-xl font-black text-primary-900 uppercase tracking-tight italic">Guardian Details</h3>
                </div>
                <div className="space-y-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Guardian Name</p>
                    <p className="text-sm font-bold text-primary-900">{student.guardian_name || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Phone Number</p>
                    <p className="text-sm font-bold text-primary-900">{student.guardian_phone || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Relationship</p>
                    <p className="text-sm font-bold text-primary-900">{student.guardian_relationship || 'Parent/Guardian'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-primary-100 rounded-[2.5rem] p-10 space-y-8 shadow-sm">
              <div className="flex items-center gap-4 border-b border-primary-50 pb-6">
                <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-800 shadow-sm">
                  <GraduationCap size={24} />
                </div>
                <h3 className="text-xl font-black text-primary-900 uppercase tracking-tight italic">Educational Background</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Institution Name</p>
                  <p className="text-sm font-bold text-primary-900">{student.school_name || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Institution Type</p>
                  <p className="text-sm font-bold text-primary-900">{student.school_type || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Current Level / Class</p>
                  <p className="text-sm font-bold text-primary-900">{student.current_class || 'N/A'}</p>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">School Address</p>
                  <p className="text-sm font-bold text-primary-900">{student.school_address || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">School Contact</p>
                  <p className="text-sm font-bold text-primary-900">{student.school_contact_number || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'performance' && (
          <div className="space-y-8">
            <div className="bg-white border border-primary-100 rounded-[2.5rem] p-8 md:p-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-800 shadow-sm">
                    <GraduationCap size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-primary-900 uppercase tracking-tight italic">Academic Status</h3>
                    <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">
                      Performance tracking per {isUniversity ? 'Semester' : 'Term'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={Boolean(student.is_performance_requested) || isSaving}
                  onClick={() =>
                    setConfirmModal({
                      isOpen: true,
                      title: 'Request Performance Update',
                      description: `Send an email and dashboard notification requesting ${student.full_name || student.email}'s latest academic results?`,
                      type: 'info',
                      onConfirm: handleRequestPerformance
                    })
                  }
                  className="px-5 py-3 bg-primary-800 hover:bg-primary-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all disabled:opacity-50"
                >
                  <Send size={14} />
                  {student.is_performance_requested ? 'Update Requested' : 'Request Update'}
                </button>
              </div>

              {academicRecords.length > 0 ? (
                <div className="space-y-6">
                  {academicRecords.map((record) => (
                    <div
                      key={record.id}
                      className="p-6 bg-primary-50 rounded-3xl border border-primary-100 space-y-5 hover:border-primary-300 transition-all"
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-center gap-6">
                          <div className="w-16 h-16 rounded-2xl bg-white flex flex-col items-center justify-center border border-primary-100 shadow-sm shrink-0">
                            <span className="text-[10px] font-black text-primary-400 uppercase tracking-tighter">
                              {isUniversity ? 'GPA' : 'Score'}
                            </span>
                            <span className="text-lg font-black text-primary-900 italic">{record.gpa ?? 'N/A'}</span>
                          </div>
                          <div>
                            <p className="text-sm font-black text-primary-900 uppercase tracking-tight">
                              {record.level} • {record.session} • {record.term}
                            </p>
                            <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest mt-1">
                              Submitted on {new Date(record.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          {(record.documents_url || []).map((url, idx) => (
                            <a
                              key={url}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 px-4 py-2 bg-white border border-primary-100 rounded-xl text-[10px] font-black uppercase tracking-widest text-primary-700 hover:text-primary-900 transition-all"
                            >
                              <Eye size={14} /> Result {(record.documents_url?.length || 0) > 1 ? idx + 1 : ''}
                            </a>
                          ))}

                          {record.status === 'pending' ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() =>
                                  setConfirmModal({
                                    isOpen: true,
                                    title: 'Approve Academic Record',
                                    description: `Approve this record for ${record.term} ${record.session}?`,
                                    type: 'success',
                                    onConfirm: async () => {
                                      setIsSaving(true)
                                      try {
                                        const res = await verifyAcademicRecord(record.id, student.id)
                                        if (res.warning) toast.warning(res.warning)
                                        else toast.success('Academic record approved')
                                        await refreshData()
                                        setConfirmModal((prev) => ({ ...prev, isOpen: false }))
                                      } catch (err: unknown) {
                                        toast.error(err instanceof Error ? err.message : 'Approval failed')
                                      } finally {
                                        setIsSaving(false)
                                      }
                                    }
                                  })
                                }
                                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-900/20 hover:bg-emerald-700 transition-all disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => {
                                  setRejectRecordTarget(record)
                                  setRejectFeedback('')
                                }}
                                className="px-4 py-2 bg-red-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-red-900/20 hover:bg-red-700 transition-all disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span
                              className={cn(
                                'px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-sm',
                                record.status === 'verified' ? 'bg-primary-800 text-white' : 'bg-red-100 text-red-700'
                              )}
                            >
                              {record.status === 'verified' ? 'Verified' : 'Rejected'}
                            </span>
                          )}
                        </div>
                      </div>

                      {record.courses && record.courses.length > 0 && (
                        <div className="pt-4 border-t border-primary-100/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {record.courses.map((course, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between px-4 py-2.5 bg-white rounded-xl border border-primary-100"
                            >
                              <div className="min-w-0 pr-2">
                                <p className="text-[10px] font-black text-primary-700 uppercase">{course.code}</p>
                                <p className="text-xs font-semibold text-primary-900 truncate">{course.title}</p>
                              </div>
                              <span className="px-2.5 py-1 rounded-lg bg-primary-50 text-xs font-black text-primary-900">
                                {course.grade}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-16 text-center bg-primary-50/50 rounded-[2rem] border-2 border-dashed border-primary-100">
                  <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center mx-auto mb-4 text-primary-300 shadow-sm">
                    <TrendingUp size={32} />
                  </div>
                  <h4 className="text-lg font-black text-primary-900 uppercase tracking-tight italic">No Performance Records</h4>
                  <p className="text-xs text-primary-700/50 font-bold uppercase tracking-widest mt-2 max-w-xs mx-auto leading-relaxed">
                    This student hasn&apos;t submitted any results for {isUniversity ? 'semesters' : 'terms'} yet.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'financials' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Registered Bank Details */}
              <div className="bg-white border border-primary-100 rounded-[2.5rem] p-8 space-y-6">
                <div className="flex items-center gap-4 border-b border-primary-50 pb-5">
                  <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-800 shadow-sm">
                    <Building2 size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-primary-900 uppercase tracking-tight italic">Bank Account Details</h3>
                    <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">Destination for stipends</p>
                  </div>
                </div>

                {hasBankDetails ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-1 sm:col-span-2">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Account Name</p>
                      <p className="text-sm font-bold text-primary-900 uppercase">{student.bank_details?.accountName}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Account Number</p>
                      <p className="text-sm font-black font-mono text-primary-900">{student.bank_details?.accountNumber}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Bank Name</p>
                      <p className="text-sm font-bold text-primary-900 uppercase">{student.bank_details?.bankName}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 bg-amber-50 border border-amber-100 rounded-2xl flex items-start gap-3">
                    <AlertCircle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs font-semibold text-amber-800 leading-relaxed">
                      This scholar has not added their bank account details yet. Ask them to update their Financials tab before sending funds.
                    </p>
                  </div>
                )}
              </div>

              {/* Monthly Stipend Configuration */}
              <form onSubmit={handleUpdateStipend} className="bg-white border border-primary-100 rounded-[2.5rem] p-8 space-y-6">
                <div className="flex items-center gap-4 border-b border-primary-50 pb-5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 shadow-sm">
                    <DollarSign size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-primary-900 uppercase tracking-tight italic">Assigned Stipend</h3>
                    <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">Default disbursement amount</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-end">
                  <div className="flex-1 w-full space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">
                      Stipend Amount (₦)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      value={stipendInput}
                      onChange={(e) => setStipendInput(e.target.value)}
                      className="w-full px-5 py-3.5 bg-primary-50 border border-primary-100 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm font-black"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full sm:w-auto px-6 py-3.5 bg-primary-800 hover:bg-primary-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    Save Stipend
                  </button>
                </div>
              </form>
            </div>

            {/* Disbursement History */}
            <div className="bg-white border border-primary-100 rounded-[2.5rem] p-8 md:p-10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-800 shadow-sm">
                    <CreditCard size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-primary-900 uppercase tracking-tight italic">Financial Records</h3>
                    <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">
                      Total Disbursed: ₦{totalDisbursed.toLocaleString()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDisburseModal(true)}
                  className="flex items-center gap-2 px-6 py-3 bg-primary-800 hover:bg-primary-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary-900/20 transition-all"
                >
                  <Plus size={16} /> New Disbursement
                </button>
              </div>

              {disbursements.length > 0 ? (
                <div className="space-y-4">
                  {disbursements.map((payment) => (
                    <div
                      key={payment.id}
                      className="p-6 bg-primary-50 rounded-3xl border border-primary-100 flex flex-col md:flex-row md:items-center justify-between gap-6"
                    >
                      <div className="flex items-center gap-6">
                        <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-emerald-600 border border-primary-100 shadow-sm">
                          <CreditCard size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-black text-primary-900 uppercase tracking-tight italic">
                            ₦{Number(payment.amount).toLocaleString()}
                          </p>
                          <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest mt-1">
                            {payment.term} • {payment.session}
                            {payment.reference ? ` • Ref: ${payment.reference}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-[10px] font-black text-primary-900 uppercase tracking-tighter italic">Disbursed on</p>
                          <p className="text-[10px] font-bold text-primary-400">
                            {new Date(payment.payment_date).toLocaleDateString()}
                          </p>
                        </div>
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-black uppercase tracking-widest border border-emerald-100">
                          Paid
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-16 text-center bg-primary-50/50 rounded-[2rem] border-2 border-dashed border-primary-100">
                  <DollarSign size={32} className="mx-auto text-primary-300 mb-4" />
                  <p className="text-xs text-primary-700/50 font-bold uppercase tracking-widest">No disbursements yet.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Disbursement Modal */}
      <AnimatePresence>
        {showDisburseModal && (
          <div className="fixed inset-0 bg-primary-950/40 backdrop-blur-sm flex items-center justify-center z-50 p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="bg-white rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl border border-primary-100"
            >
              <div className="p-8 bg-primary-800 text-white relative">
                <button
                  type="button"
                  onClick={() => setShowDisburseModal(false)}
                  className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-xl transition-all"
                >
                  <X size={20} />
                </button>
                <DollarSign className="mb-4 text-primary-300" size={32} />
                <h3 className="text-2xl font-black uppercase tracking-tight italic">New Disbursement</h3>
                <p className="text-xs font-bold text-primary-300 uppercase tracking-widest mt-1">Confirm payment details</p>
              </div>
              <form onSubmit={handleDisburse} className="p-8 space-y-5">
                {!hasBankDetails && (
                  <div className="p-3.5 bg-amber-50 border border-amber-100 rounded-xl text-[11px] font-semibold text-amber-800 flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    Scholar has no registered bank details on file.
                  </div>
                )}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Amount (₦)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="any"
                    value={disburseAmount}
                    onChange={(e) => setDisburseAmount(e.target.value)}
                    className="w-full px-5 py-3.5 bg-primary-50 border border-primary-100 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm font-black italic"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">
                      {isUniversity ? 'Semester' : 'Term'}
                    </label>
                    <select
                      value={disburseTerm}
                      onChange={(e) => setDisburseTerm(e.target.value)}
                      className="w-full px-4 py-3.5 bg-primary-50 border border-primary-100 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-[11px] font-black uppercase tracking-widest appearance-none"
                    >
                      {isUniversity ? (
                        <>
                          <option value="Semester 1">Semester 1</option>
                          <option value="Semester 2">Semester 2</option>
                        </>
                      ) : (
                        <>
                          <option value="Term 1">Term 1</option>
                          <option value="Term 2">Term 2</option>
                          <option value="Term 3">Term 3</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Session</label>
                    <input
                      required
                      type="text"
                      value={disburseSession}
                      onChange={(e) => setDisburseSession(e.target.value)}
                      className="w-full px-4 py-3.5 bg-primary-50 border border-primary-100 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-[11px] font-black uppercase tracking-widest"
                      placeholder="2025/2026"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">
                    Transaction Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={disburseReference}
                    onChange={(e) => setDisburseReference(e.target.value)}
                    placeholder="e.g. TRX-948201"
                    className="w-full px-5 py-3.5 bg-primary-50 border border-primary-100 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-xs font-bold"
                  />
                </div>
                <div className="pt-2 space-y-3">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full py-4 bg-primary-800 hover:bg-primary-900 text-white rounded-[1.8rem] text-xs font-black uppercase tracking-widest shadow-xl shadow-primary-900/20 transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}
                    Confirm Disbursement
                  </button>
                  <p className="text-[9px] text-center text-primary-400 font-bold uppercase tracking-tight">
                    Notification email will be sent to student
                  </p>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reject Performance Record Modal */}
      <AnimatePresence>
        {rejectRecordTarget && (
          <div className="fixed inset-0 bg-primary-950/40 backdrop-blur-sm flex items-center justify-center z-50 p-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="bg-white rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl border border-primary-100 p-8 space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-black text-primary-900 uppercase tracking-tight">Reject Academic Record</h3>
                <button
                  type="button"
                  onClick={() => setRejectRecordTarget(null)}
                  className="p-2 text-primary-400 hover:text-primary-800 rounded-xl"
                >
                  <X size={18} />
                </button>
              </div>
              <p className="text-xs font-medium text-primary-700/70">
                Reject submission for <strong>{rejectRecordTarget.term} {rejectRecordTarget.session}</strong> and request a re-upload.
              </p>
              <form onSubmit={handleRejectRecordSubmit} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">
                    Feedback for Student (Optional)
                  </label>
                  <textarea
                    value={rejectFeedback}
                    onChange={(e) => setRejectFeedback(e.target.value)}
                    placeholder="e.g., Transcript image is blurry, please upload an official PDF..."
                    className="w-full p-4 bg-primary-50 border border-primary-100 rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 text-xs min-h-[100px] resize-none"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => setRejectRecordTarget(null)}
                    className="flex-1 py-3.5 bg-primary-50 text-primary-800 rounded-2xl text-xs font-bold hover:bg-primary-100 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex-1 py-3.5 bg-red-600 text-white rounded-2xl text-xs font-bold hover:bg-red-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                    Reject &amp; Notify
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => !isSaving && setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        description={confirmModal.description}
        type={confirmModal.type}
        isLoading={isSaving}
      />
    </div>
  )
}
