'use client'

import React, { useEffect, useState, use } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  User,
  FileText,
  GraduationCap,
  DollarSign,
  ChevronLeft,
  Calendar,
  Building2,
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  TrendingUp,
  CreditCard,
  Plus,
  Save,
  Info,
  Shield,
  XCircle,
  Clock,
  MapPin,
  Users,

  Phone
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import {
  updateStipendAmount,
  disburseStipend,
  getStudentOnboardingData,
  metExpectations,
  withdrawScholarship,
  grantGrace,
  verifyAcademicRecord,
  rejectAcademicRecord
} from '@/app/actions/admin'
import ConfirmModal from '@/components/ui/ConfirmModal'

export default function StudentProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')
  const [student, setStudent] = useState<any>(null)
  const [academicRecords, setAcademicRecords] = useState<any[]>([])
  const [disbursements, setDisbursements] = useState<any[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [actionMessage, setActionMessage] = useState({ type: '', text: '' })

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
    type: 'info' | 'danger' | 'success';
  }>({
    isOpen: false,
    title: '',
    description: '',
    onConfirm: () => {},
    type: 'info'
  })

  // Disbursement Form
  const [showDisburseModal, setShowDisburseModal] = useState(false)
  const [disburseAmount, setDisburseAmount] = useState('')
  const [disburseTerm, setDisburseTerm] = useState('Term 1')
  const [disburseSession, setDisburseSession] = useState('2023/2024')

  const supabase = createClient()

  useEffect(() => {
    fetchStudentData()
  }, [id])

  const fetchStudentData = async () => {
    setLoading(true)

    // Fetch Profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    // Fetch Biodata
    const { data: biodata } = await supabase
      .from('student_biodata')
      .select('*')
      .eq('user_id', id)
      .maybeSingle()

    let mergedStudent = { ...profile, ...biodata }
    if (profile?.email) {
      const candidate = await getStudentOnboardingData(profile.email)
      if (candidate) {
        mergedStudent = {
          ...mergedStudent,
          school_name: mergedStudent.school_name || candidate.school_name,
          school_type: mergedStudent.school_type || candidate.school_type,
          current_class: mergedStudent.current_class || candidate.current_class,
          school_address: mergedStudent.school_address || candidate.school_address,
          school_contact_number: mergedStudent.school_contact_number || candidate.school_contact_number,
          phone: mergedStudent.phone || candidate.phone || candidate.contact_number,
          contact_address: mergedStudent.contact_address || candidate.permanent_address,
          guardian_name: mergedStudent.guardian_name || candidate.parent_guardian_name,
          guardian_phone: mergedStudent.guardian_phone || candidate.parent_guardian_phone,
          guardian_relationship: mergedStudent.guardian_relationship || candidate.guardian_relationship,
          dob: mergedStudent.dob || candidate.dob,
          gender: mergedStudent.gender || candidate.gender,
          home_town: mergedStudent.home_town || candidate.home_town,
          state: mergedStudent.state || candidate.state,
          lga: mergedStudent.lga || candidate.lga,
          reg_no: mergedStudent.reg_no || candidate.reg_no,
          admission_letter_url: candidate.documents_url?.find((u: string) => u.includes('admission')),
          student_id_url: candidate.documents_url?.find((u: string) => u.includes('id_card')),
          candidate_docs: candidate.documents_url
        }
      }
    }

    const { data: academics } = await supabase
      .from('performance_records')
      .select('*')
      .eq('student_id', id)
      .order('created_at', { ascending: false })

    const { data: payments } = await supabase
      .from('stipend_disbursements')
      .select('*')
      .eq('student_id', id)
      .order('payment_date', { ascending: false })

    if (profile) {
      setStudent(mergedStudent)
      setAcademicRecords(academics || [])
      setDisbursements(payments || [])
      setDisburseAmount(profile.stipend_amount?.toString() || '0')
    }
    setLoading(false)
  }

  const handleStatusAction = async (action: 'met' | 'withdraw' | 'grace') => {
    console.log('handleStatusAction called with:', action, 'for ID:', id)
    setIsSaving(true)
    try {
      if (action === 'met') await metExpectations(id)
      if (action === 'withdraw') await withdrawScholarship(id)
      if (action === 'grace') await grantGrace(id)

      setActionMessage({ type: 'success', text: `Scholarship status updated successfully!` })
      await fetchStudentData()
    } catch (err: any) {
      console.error('Status action failed:', err)
      setActionMessage({ type: 'error', text: `Action failed: ${err.message || 'Unknown error'}` })
    }
    setIsSaving(false)
    setTimeout(() => setActionMessage({ type: '', text: '' }), 3000)
  }

  const handleUpdateStipend = async () => {
    setIsSaving(true)
    await updateStipendAmount(id, parseFloat(disburseAmount))
    await fetchStudentData()
    setIsSaving(false)
  }

  const handleDisburse = async () => {
    setIsSaving(true)
    await disburseStipend(id, parseFloat(disburseAmount), disburseTerm, disburseSession)
    await fetchStudentData()
    setShowDisburseModal(false)
    setIsSaving(false)
  }

  if (loading) return (
    <div className="p-20 flex flex-col items-center justify-center gap-4">
      <Loader2 size={40} className="text-primary-800 animate-spin" />
      <p className="text-xs font-black text-primary-700/40 uppercase tracking-widest italic">Synchronizing Student Data...</p>
    </div>
  )

  if (!student) return <div className="p-20 text-center font-black text-red-500 uppercase">Student Not Found</div>

  const tabs = [
    { id: 'overview', label: 'Overview', icon: User },
    { id: 'biodata', label: 'Bio Data', icon: Info },
    { id: 'performance', label: 'Performance', icon: GraduationCap },
    { id: 'financials', label: 'Financials', icon: DollarSign },
  ]

  return (
    <div className="p-8 space-y-8 pb-24">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/students" className="p-3 bg-white  border border-primary-100  rounded-2xl text-primary-400 hover:text-primary-800 transition-all shadow-sm">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-black text-primary-900  uppercase tracking-tight italic">
                {student.full_name}
              </h1>
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                student.scholarship_status === 'active' ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                  student.scholarship_status === 'withdrawn' ? "bg-red-50 text-red-600 border-red-100" :
                    "bg-amber-50 text-amber-600 border-amber-100"
              )}>
                {student.scholarship_status || 'Active'}
              </span>
            </div>
            <p className="text-xs text-primary-700/50  font-bold uppercase tracking-widest mt-1">
              {student.school_name} • {student.current_class}
            </p>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'Met Expectations',
                  description: `Are you sure you want to mark ${student.full_name}'s performance as verified and set their status to active?`,
                  type: 'success',
                  onConfirm: () => {
                    handleStatusAction('met')
                    setConfirmModal(prev => ({ ...prev, isOpen: false }))
                  }
                })
              }}
              disabled={isSaving}
              className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-emerald-900/20 transition-all flex items-center gap-2"
            >
              <ShieldCheck size={16} /> Met Expectations
            </button>
            <button
              onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'Grant Grace Period',
                  description: `Are you sure you want to grant a grace period to ${student.full_name}?`,
                  type: 'info',
                  onConfirm: () => {
                    handleStatusAction('grace')
                    setConfirmModal(prev => ({ ...prev, isOpen: false }))
                  }
                })
              }}
              disabled={isSaving}
              className="px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-amber-900/20 transition-all flex items-center gap-2"
            >
              <Clock size={16} /> Grant Grace
            </button>
            <button
              onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'Withdraw Scholarship',
                  description: `Are you sure you want to withdraw the scholarship for ${student.full_name}? This action is serious.`,
                  type: 'danger',
                  onConfirm: () => {
                    handleStatusAction('withdraw')
                    setConfirmModal(prev => ({ ...prev, isOpen: false }))
                  }
                })
              }}
              disabled={isSaving}
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-red-900/20 transition-all flex items-center gap-2"
            >
              <XCircle size={16} /> Withdraw
            </button>
        </div>
      </div>

      <AnimatePresence>
        {actionMessage.text && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className={cn("p-4 rounded-2xl font-bold text-sm text-center shadow-xl border", actionMessage.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600')}>
            {actionMessage.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs Navigation */}
      <div className="flex gap-2 p-1 bg-white  border border-primary-100  rounded-2xl w-fit">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-2 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                isActive ? "bg-primary-800 text-white shadow-lg shadow-primary-900/20" : "text-primary-700/50 hover:bg-primary-50 "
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
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Basic Info Card */}
            <div className="md:col-span-2 bg-white  border border-primary-100  rounded-[2.5rem] p-10 space-y-10">
              <div className="flex items-center gap-4 border-b border-primary-50  pb-6">
                <div className="w-12 h-12 rounded-2xl bg-primary-100  flex items-center justify-center text-primary-800 shadow-sm">
                  <User size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Basic Profile</h3>
                  <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">Core account identity</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Full Legal Name</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.full_name}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Email Address</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.email}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Phone Number</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.phone}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Admission Year</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.admission_year}</p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="space-y-8">
              <div className="bg-primary-800 rounded-[2.5rem] p-8 text-white shadow-2xl shadow-primary-900/40 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-500" />
                <div className="relative z-10">
                  <DollarSign className="mb-4 text-primary-300" size={32} />
                  <p className="text-xs font-black uppercase tracking-widest text-primary-200 mb-1">Monthly Stipend</p>
                  <h3 className="text-4xl font-black italic">₦{student.stipend_amount?.toLocaleString()}</h3>
                </div>
              </div>

              <div className="bg-white  border border-primary-100  rounded-[2.5rem] p-8 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <TrendingUp className="text-primary-800" size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary-700/50">Scholarship Status</span>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-primary-50  rounded-2xl border border-primary-100 ">
                    <p className="text-xs font-bold text-primary-900  uppercase tracking-tight">Active Since</p>
                    <p className="text-xs font-black text-primary-800">{new Date(student.created_at).getFullYear()}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'biodata' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Personal Details */}
              <div className="bg-white  border border-primary-100  rounded-[2.5rem] p-10 space-y-8 shadow-sm">
                <div className="flex items-center gap-4 border-b border-primary-50  pb-6">
                  <div className="w-12 h-12 rounded-2xl bg-primary-100  flex items-center justify-center text-primary-800 shadow-sm">
                    <User size={24} />
                  </div>
                  <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Personal Information</h3>
                </div>
                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Reg No</p>
                    <p className="text-sm font-bold text-primary-900  uppercase tracking-tight">{student.reg_no || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Date of Birth</p>
                    <p className="text-sm font-bold text-primary-900 ">{student.dob || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Gender</p>
                    <p className="text-sm font-bold text-primary-900 ">{student.gender || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Home Town</p>
                    <p className="text-sm font-bold text-primary-900 ">{student.home_town || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">State of Origin</p>
                    <p className="text-sm font-bold text-primary-900 ">{student.state || 'N/A'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">LGA / City</p>
                    <p className="text-sm font-bold text-primary-900 ">{student.lga || 'N/A'}</p>
                  </div>

                  <div className="md:col-span-2 space-y-1 pt-4 border-t border-primary-50">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Residential Address</p>
                    <p className="text-sm font-bold text-primary-900  leading-relaxed">{student.contact_address || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Guardian */}
              <div className="space-y-8">
                <div className="bg-white  border border-primary-100  rounded-[2.5rem] p-10 space-y-8 shadow-sm">
                  <div className="flex items-center gap-4 border-b border-primary-50  pb-6">
                    <div className="w-12 h-12 rounded-2xl bg-amber-50  flex items-center justify-center text-amber-600 shadow-sm">
                      <Users size={24} />
                    </div>
                    <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Guardian Details</h3>
                  </div>
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Guardian Name</p>
                      <p className="text-sm font-bold text-primary-900 ">{student.guardian_name || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Phone Number</p>
                      <p className="text-sm font-bold text-primary-900 ">{student.guardian_phone || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Relationship</p>
                      <p className="text-sm font-bold text-primary-900 ">{student.guardian_relationship || 'Parent/Guardian'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Educational Background */}
            <div className="bg-white  border border-primary-100  rounded-[2.5rem] p-10 space-y-8 shadow-sm">
              <div className="flex items-center gap-4 border-b border-primary-50  pb-6">
                <div className="w-12 h-12 rounded-2xl bg-primary-100  flex items-center justify-center text-primary-800 shadow-sm">
                  <GraduationCap size={24} />
                </div>
                <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Educational Background</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Institution Name</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.school_name || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Institution Type</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.school_type || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Current Level / Class</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.current_class || 'N/A'}</p>
                </div>
                <div className="md:col-span-2 space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">School Address</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.school_address || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">School Contact</p>
                  <p className="text-sm font-bold text-primary-900 ">{student.school_contact_number || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'performance' && (
          <div className="space-y-8">
            {/* Academic Summary Card */}
            <div className="bg-white  border border-primary-100  rounded-[2.5rem] p-10">
              <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary-100  flex items-center justify-center text-primary-800 shadow-sm">
                    <GraduationCap size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Academic Status</h3>
                    <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">Performance tracking per {student.school_type === 'University' ? 'Semester' : 'Term'}</p>
                  </div>
                </div>
              </div>

              {academicRecords.length > 0 ? (
                <div className="space-y-6">
                  {academicRecords.map((record) => (
                    <div key={record.id} className="p-6 bg-primary-50  rounded-3xl border border-primary-100  flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-primary-300 transition-all group">
                      <div className="flex items-center gap-6">
                        <div className="w-14 h-14 rounded-2xl bg-white  flex flex-col items-center justify-center border border-primary-100  shadow-sm">
                          <span className="text-[10px] font-black text-primary-400 uppercase tracking-tighter">GPA</span>
                          <span className="text-lg font-black text-primary-900  italic">{record.gpa}</span>
                        </div>
                        <div>
                          <p className="text-sm font-black text-primary-900  uppercase tracking-tight">
                            {record.session} • {record.term}
                          </p>
                          <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest mt-1">Submitted on {new Date(record.created_at).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {record.documents_url?.[0] && (
                          <a href={record.documents_url[0]} target="_blank" className="flex items-center gap-2 px-5 py-2 bg-white  border border-primary-100  rounded-xl text-[10px] font-black uppercase tracking-widest text-primary-700 hover:text-primary-900 transition-all">
                            <Eye size={14} /> View Result
                          </a>
                        )}
                        {record.status === 'pending' ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setConfirmModal({
                                  isOpen: true,
                                  title: 'Approve Academic Record',
                                  description: `Approve this record for ${record.term} ${record.session}?`,
                                  type: 'success',
                                  onConfirm: async () => {
                                    setIsSaving(true)
                                    await verifyAcademicRecord(record.id, student.id)
                                    await fetchStudentData()
                                    setIsSaving(false)
                                    setConfirmModal(prev => ({ ...prev, isOpen: false }))
                                  }
                                })
                              }}
                              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-emerald-900/20 hover:bg-emerald-700 transition-all"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => {
                                setConfirmModal({
                                  isOpen: true,
                                  title: 'Reject Academic Record',
                                  description: `Reject this record and request re-submission?`,
                                  type: 'danger',
                                  onConfirm: async () => {
                                    setIsSaving(true)
                                    await rejectAcademicRecord(record.id, student.id)
                                    await fetchStudentData()
                                    setIsSaving(false)
                                    setConfirmModal(prev => ({ ...prev, isOpen: false }))
                                  }
                                })
                              }}
                              className="px-4 py-2 bg-red-600 text-white rounded-xl text-[9px] font-black uppercase tracking-widest shadow-lg shadow-red-900/20 hover:bg-red-700 transition-all"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className={cn(
                            "px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-sm",
                            record.status === 'verified' ? "bg-primary-800 text-white" : "bg-red-100 text-red-700"
                          )}>
                            {record.status === 'verified' ? 'Verified' : 'Rejected'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-16 text-center bg-primary-50/50  rounded-[2rem] border-2 border-dashed border-primary-100 ">
                  <div className="w-16 h-16 rounded-full bg-white  flex items-center justify-center mx-auto mb-4 text-primary-300 shadow-sm">
                    <TrendingUp size={32} />
                  </div>
                  <h4 className="text-lg font-black text-primary-900  uppercase tracking-tight italic">No Performance Records</h4>
                  <p className="text-xs text-primary-700/50 font-bold uppercase tracking-widest mt-2 max-w-xs mx-auto leading-relaxed">
                    This student hasn't submitted any results for {student.school_type === 'University' ? 'semesters' : 'terms'} yet.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'financials' && (
          <div className="space-y-8">
            <div className="bg-white  border border-primary-100  rounded-[2.5rem] p-10">
              <div className="flex items-center justify-between mb-10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary-100  flex items-center justify-center text-primary-800 shadow-sm">
                    <DollarSign size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Financial Records</h3>
                    <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">Stipend disbursement history</p>
                  </div>
                </div>
                <button onClick={() => setShowDisburseModal(true)} className="flex items-center gap-2 px-6 py-3 bg-primary-800 hover:bg-primary-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-primary-900/20 transition-all">
                  <Plus size={16} /> New Disbursement
                </button>
              </div>

              {disbursements.length > 0 ? (
                <div className="space-y-4">
                  {disbursements.map((payment) => (
                    <div key={payment.id} className="p-6 bg-primary-50  rounded-3xl border border-primary-100  flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="flex items-center gap-6">
                        <div className="w-12 h-12 rounded-2xl bg-white  flex items-center justify-center text-emerald-600 border border-primary-100  shadow-sm">
                          <CreditCard size={20} />
                        </div>
                        <div>
                          <p className="text-sm font-black text-primary-900  uppercase tracking-tight italic">₦{payment.amount.toLocaleString()}</p>
                          <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest mt-1">{payment.term} • {payment.session}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-[10px] font-black text-primary-900  uppercase tracking-tighter italic">Disbursed on</p>
                          <p className="text-[10px] font-bold text-primary-400">{new Date(payment.payment_date).toLocaleDateString()}</p>
                        </div>
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-black uppercase tracking-widest border border-emerald-100">Paid</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-16 text-center bg-primary-50/50  rounded-[2rem] border-2 border-dashed border-primary-100 ">
                  <DollarSign size={32} className="mx-auto text-primary-300 mb-4" />
                  <p className="text-xs text-primary-700/50 font-bold uppercase tracking-widest">No disbursements yet.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Disbursement Modal */}
      {showDisburseModal && (
        <div className="fixed inset-0 bg-primary-950/40 backdrop-blur-sm flex items-center justify-center z-50 p-6">
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="bg-white  rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl border border-primary-100 ">
            <div className="p-8 bg-primary-800 text-white relative">
              <button onClick={() => setShowDisburseModal(false)} className="absolute top-6 right-6 p-2 hover:bg-white/10 rounded-xl transition-all">
                <ChevronLeft className="rotate-90" />
              </button>
              <DollarSign className="mb-4 text-primary-300" size={32} />
              <h3 className="text-2xl font-black uppercase tracking-tight italic">New Disbursement</h3>
              <p className="text-xs font-bold text-primary-300 uppercase tracking-widest mt-1">Confirm payment details</p>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Amount (₦)</label>
                <input type="number" value={disburseAmount} onChange={(e) => setDisburseAmount(e.target.value)} className="w-full px-5 py-4 bg-primary-50  border border-primary-100  rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm font-black italic" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">{student.school_type === 'University' ? 'Semester' : 'Term'}</label>
                  <select value={disburseTerm} onChange={(e) => setDisburseTerm(e.target.value)} className="w-full px-4 py-4 bg-primary-50  border border-primary-100  rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-[10px] font-black uppercase tracking-widest appearance-none">
                    {student.school_type === 'University' ? (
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
                  <input type="text" value={disburseSession} onChange={(e) => setDisburseSession(e.target.value)} className="w-full px-4 py-4 bg-primary-50  border border-primary-100  rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-[10px] font-black uppercase tracking-widest" placeholder="2023/2024" />
                </div>
              </div>
              <div className="pt-4 space-y-3">
                <button onClick={handleDisburse} disabled={isSaving} className="w-full py-5 bg-primary-800 hover:bg-primary-900 text-white rounded-[1.8rem] text-xs font-black uppercase tracking-widest shadow-xl shadow-primary-900/20 transition-all flex items-center justify-center gap-3 active:scale-95">
                  {isSaving ? <Loader2 size={20} className="animate-spin" /> : <ShieldCheck size={20} />}
                  Confirm Disbursement
                </button>
                <p className="text-[9px] text-center text-primary-400 font-bold uppercase tracking-tight">Notification email will be sent to student</p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        description={confirmModal.description}
        type={confirmModal.type}
        isLoading={isSaving}
      />
    </div>
  )
}
