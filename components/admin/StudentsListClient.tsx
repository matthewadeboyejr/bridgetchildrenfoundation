'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Search,
  Filter,
  Download,
  Mail,
  ShieldCheck,
  AlertCircle,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Building2,
  GraduationCap,
  MoreVertical,
  Send,
  Loader2,
  ArrowUpRight
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import ConfirmModal from '@/components/ui/ConfirmModal'
import VerificationModal from '@/components/admin/VerificationModal'
import PerformanceReviewModal from '@/components/admin/PerformanceReviewModal'
import OnboardingTour from '@/components/shared/OnboardingTour'
import { fullMasterTour } from '@/constants/platformTours'
import { cn } from '@/lib/utils'
import {
  type AdminStudentListItem,
  getAdminStudentsList,
  requestStudentPerformance,
  bulkRequestStudentPerformance,
  verifyStudent,
  rejectVerification,
  verifyPerformance,
  rejectPerformance
} from '@/app/actions/admin'

type StatusTab = 'all' | 'active' | 'needs_review' | 'requested' | 'grace_period' | 'withdrawn'

interface StudentsListClientProps {
  initialStudents: AdminStudentListItem[]
}

function escapeCsvCell(value: string | number | null | undefined) {
  const str = String(value ?? '')
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export default function StudentsListClient({ initialStudents }: StudentsListClientProps) {
  const router = useRouter()
  const [students, setStudents] = useState<AdminStudentListItem[]>(initialStudents)
  const [refreshing, setRefreshing] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedYear, setSelectedYear] = useState<string>('All')
  const [selectedSchoolType, setSelectedSchoolType] = useState<string>('All')
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const [requesting, setRequesting] = useState(false)
  const [bulkRequesting, setBulkRequesting] = useState(false)
  const [isBulkConfirmOpen, setIsBulkConfirmOpen] = useState(false)
  const [verifying, setVerifying] = useState(false)

  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false)
  const [isPerformanceModalOpen, setIsPerformanceModalOpen] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState<AdminStudentListItem | null>(null)
  const [openMenu, setOpenMenu] = useState<{
    student: AdminStudentListItem
    top: number
    right: number
    openUp: boolean
  } | null>(null)

  useEffect(() => {
    setStudents(initialStudents)
  }, [initialStudents])

  useEffect(() => {
    if (!openMenu) return
    const closeMenu = () => setOpenMenu(null)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
    }
    window.addEventListener('scroll', closeMenu, true)
    window.addEventListener('resize', closeMenu)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('scroll', closeMenu, true)
      window.removeEventListener('resize', closeMenu)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [openMenu])

  const refreshStudents = async () => {
    setRefreshing(true)
    try {
      const fresh = await getAdminStudentsList()
      setStudents(fresh)
      router.refresh()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to refresh student list')
    } finally {
      setRefreshing(false)
    }
  }

  const handleToggleMenu = (e: React.MouseEvent<HTMLButtonElement>, student: AdminStudentListItem) => {
    if (openMenu?.student.id === student.id) {
      setOpenMenu(null)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < 220
    setOpenMenu({
      student,
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      right: window.innerWidth - rect.right,
      openUp
    })
  }

  const handleRequestPerformance = async () => {
    if (!selectedStudent) return
    setRequesting(true)
    try {
      const result = await requestStudentPerformance(selectedStudent.id)
      if (result.warning) {
        toast.warning(result.warning)
      } else {
        toast.success(`Performance request sent to ${selectedStudent.full_name || selectedStudent.email}`)
      }
      await refreshStudents()
      setIsRequestModalOpen(false)
      setSelectedStudent(null)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to request performance')
    } finally {
      setRequesting(false)
    }
  }

  const handleBulkRequestPerformance = async () => {
    if (selectedIds.length === 0) return
    setBulkRequesting(true)
    try {
      const result = await bulkRequestStudentPerformance(selectedIds)
      if (result.emailFailures > 0) {
        toast.warning(
          `Requested performance for ${result.count} scholars (${result.emailFailures} notification email(s) failed).`
        )
      } else {
        toast.success(`Performance request sent to ${result.count} scholars!`)
      }
      setSelectedIds([])
      setIsBulkConfirmOpen(false)
      await refreshStudents()
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Bulk request failed')
    } finally {
      setBulkRequesting(false)
    }
  }

  const handleVerifyAction = async (isApprove: boolean, feedback = '') => {
    if (!selectedStudent) return
    setVerifying(true)
    try {
      if (isApprove) {
        await verifyStudent(selectedStudent.id)
        toast.success(`${selectedStudent.full_name || 'Scholar'} verified successfully`)
      } else {
        await rejectVerification(selectedStudent.id, feedback)
        toast.success('Verification rejected with feedback')
      }
      await refreshStudents()
      setIsVerifyModalOpen(false)
      setSelectedStudent(null)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Verification update failed')
    } finally {
      setVerifying(false)
    }
  }

  const handlePerformanceAction = async (isApprove: boolean, feedback = '') => {
    if (!selectedStudent) return
    setVerifying(true)
    try {
      const result = isApprove
        ? await verifyPerformance(selectedStudent.id)
        : await rejectPerformance(selectedStudent.id, feedback)

      if (result.warning) {
        toast.warning(result.warning)
      } else {
        toast.success(isApprove ? 'Academic performance approved' : 'Performance rejected and re-requested')
      }
      await refreshStudents()
      setIsPerformanceModalOpen(false)
      setSelectedStudent(null)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Performance review failed')
    } finally {
      setVerifying(false)
    }
  }

  const availableYears = [
    'All',
    ...Array.from(new Set(students.map((s) => s.admission_year).filter((y): y is number => Boolean(y)))).sort(
      (a, b) => b - a
    )
  ]

  const counts = {
    all: students.length,
    active: students.filter((s) => (s.scholarship_status || 'active') === 'active').length,
    needs_review: students.filter(
      (s) => s.performance_status === 'submitted' || s.verification_status === 'submitted'
    ).length,
    requested: students.filter((s) => s.is_performance_requested || s.performance_status === 'requested').length,
    grace_period: students.filter((s) => s.scholarship_status === 'grace_period').length,
    withdrawn: students.filter((s) => s.scholarship_status === 'withdrawn').length
  }

  const filtered = students.filter((s) => {
    const query = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !query ||
      s.full_name?.toLowerCase().includes(query) ||
      s.email.toLowerCase().includes(query) ||
      s.reg_no?.toLowerCase().includes(query) ||
      s.school_name?.toLowerCase().includes(query)

    const matchesYear = selectedYear === 'All' || s.admission_year?.toString() === selectedYear
    const matchesSchoolType =
      selectedSchoolType === 'All' ||
      s.school_type?.toLowerCase() === selectedSchoolType.toLowerCase()

    const status = s.scholarship_status || 'active'
    const matchesTab =
      statusTab === 'all' ||
      (statusTab === 'active' && status === 'active') ||
      (statusTab === 'needs_review' &&
        (s.performance_status === 'submitted' || s.verification_status === 'submitted')) ||
      (statusTab === 'requested' && (Boolean(s.is_performance_requested) || s.performance_status === 'requested')) ||
      (statusTab === 'grace_period' && status === 'grace_period') ||
      (statusTab === 'withdrawn' && status === 'withdrawn')

    return matchesSearch && matchesYear && matchesSchoolType && matchesTab
  })

  const filteredIds = filtered.map((s) => s.id)
  const allFilteredSelected = filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id))

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])))
    }
  }

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      toast.error('No scholars to export with current filters')
      return
    }
    const headers = [
      'Reg No',
      'Full Name',
      'Email',
      'Phone',
      'School',
      'School Type',
      'Class/Level',
      'Admission Year',
      'Scholarship Status',
      'Verification Status',
      'Performance Status',
      'Monthly Stipend (NGN)',
      'Bank Details Added'
    ]
    const rows = filtered.map((s) => [
      s.reg_no || '',
      s.full_name || '',
      s.email,
      s.phone || '',
      s.school_name || '',
      s.school_type || '',
      s.current_class || '',
      s.admission_year || '',
      s.scholarship_status || 'active',
      s.verification_status || 'pending',
      s.performance_status || 'none',
      s.stipend_amount ?? 0,
      s.bank_details?.accountNumber ? 'Yes' : 'No'
    ])

    const csvContent = [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `bridget-scholars-${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success(`Exported ${filtered.length} scholar record(s)`)
  }

  const tabs: { id: StatusTab; label: string; count: number }[] = [
    { id: 'all', label: 'All Scholars', count: counts.all },
    { id: 'active', label: 'Active', count: counts.active },
    { id: 'needs_review', label: 'Needs Review', count: counts.needs_review },
    { id: 'requested', label: 'Perf. Requested', count: counts.requested },
    { id: 'grace_period', label: 'Grace Period', count: counts.grace_period },
    { id: 'withdrawn', label: 'Withdrawn', count: counts.withdrawn }
  ]

  const kpiCards = [
    { label: 'Total Scholars', value: counts.all, icon: Users, color: 'text-primary-800', bg: 'bg-primary-100' },
    { label: 'Active Standing', value: counts.active, icon: ShieldCheck, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Needs Review', value: counts.needs_review, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Grace / Withdrawn', value: counts.grace_period + counts.withdrawn, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50' }
  ]

  return (
    <div className="space-y-8">
      <OnboardingTour steps={fullMasterTour} tourKey="admin-tour" />

      <div id="tour-student-db" className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-primary-900 mb-2 uppercase tracking-tighter">Student Database</h1>
          <p className="text-primary-700/60 font-medium">
            Manage scholars, review academic submissions, and oversee scholarship standing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            id="tour-perf-req"
            type="button"
            onClick={() => {
              if (selectedIds.length > 0) {
                setIsBulkConfirmOpen(true)
              } else {
                toast.info('Select one or more scholars in the table to request performance updates')
              }
            }}
            className="flex items-center gap-2 px-5 py-3 bg-primary-800 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-primary-900/15 hover:bg-primary-900 transition-all"
          >
            <Send size={15} />
            Request Perf.{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-5 py-3 bg-white border border-primary-100 rounded-xl text-primary-700 text-xs font-black uppercase tracking-widest shadow-sm hover:bg-primary-50 transition-all"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="p-5 rounded-3xl bg-white border border-primary-100 shadow-sm flex items-center gap-4">
              <div className={cn('w-11 h-11 rounded-2xl flex items-center justify-center shrink-0', card.bg)}>
                <Icon size={20} className={card.color} />
              </div>
              <div>
                <p className="text-2xl font-black text-primary-900 tracking-tight leading-none">{card.value}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 mt-1">{card.label}</p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white border border-primary-100 rounded-2xl shadow-sm w-fit">
        {tabs.map((tab) => {
          const isActive = statusTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all',
                isActive
                  ? 'bg-primary-800 text-white shadow-md shadow-primary-900/15'
                  : 'text-primary-700/60 hover:text-primary-900 hover:bg-primary-50'
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums',
                  isActive ? 'bg-white/20 text-white' : 'bg-primary-50 text-primary-700'
                )}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Search & Cohort / School Type Filters */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative grow">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={20} />
          <input
            type="text"
            placeholder="Search by name, email, reg no, or school..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-primary-100 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm"
          />
        </div>
        <div className="flex items-center gap-2 bg-white border border-primary-100 rounded-2xl px-4 py-2 shadow-sm">
          <GraduationCap size={18} className="text-primary-400" />
          <select
            value={selectedSchoolType}
            onChange={(e) => setSelectedSchoolType(e.target.value)}
            className="bg-transparent border-none outline-none text-sm font-bold text-primary-800 appearance-none pr-6 py-1.5"
          >
            <option value="All">All Institutions</option>
            <option value="University">University</option>
            <option value="Secondary">Secondary</option>
          </select>
        </div>
        <div className="flex items-center gap-2 bg-white border border-primary-100 rounded-2xl px-4 py-2 shadow-sm">
          <Filter size={18} className="text-primary-400" />
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="bg-transparent border-none outline-none text-sm font-bold text-primary-800 appearance-none pr-6 py-1.5"
          >
            {availableYears.map((year) => (
              <option key={year} value={year}>
                {year === 'All' ? 'All Cohorts' : `Class of ${year}`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Bulk Selection Bar */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="p-4 bg-primary-800 text-white rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-xl"
          >
            <p className="text-xs font-black uppercase tracking-widest">
              {selectedIds.length} scholar{selectedIds.length > 1 ? 's' : ''} selected
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsBulkConfirmOpen(true)}
                className="px-4 py-2 bg-white text-primary-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-primary-50 transition-all flex items-center gap-2"
              >
                <Send size={13} />
                Request Performance
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-4 py-2 bg-white/10 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/20 transition-all"
              >
                Clear
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Students Table */}
      <div className="bg-white rounded-[2.5rem] border border-primary-100 overflow-hidden shadow-sm min-h-[380px] relative">
        {refreshing && (
          <div className="absolute top-4 right-6 z-10 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-primary-500">
            <Loader2 size={14} className="animate-spin" />
            Syncing
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 text-center">
            <Users size={48} className="text-primary-100 mb-4" />
            <p className="text-primary-900 font-bold text-lg mb-1">No scholars found</p>
            <p className="text-primary-700/60 text-sm italic font-medium">No students match your current filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-primary-100 bg-primary-50/30">
                  <th className="pl-6 pr-2 py-5 w-10">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all filtered scholars"
                      className="w-4 h-4 rounded accent-primary-800 cursor-pointer"
                    />
                  </th>
                  <th className="px-6 py-5 text-xs font-bold text-primary-700/50 uppercase tracking-widest">Scholar Details</th>
                  <th className="px-6 py-5 text-xs font-bold text-primary-700/50 uppercase tracking-widest">Scholarship</th>
                  <th className="px-6 py-5 text-xs font-bold text-primary-700/50 uppercase tracking-widest text-center whitespace-nowrap">
                    Verification
                  </th>
                  <th className="px-6 py-5 text-xs font-bold text-primary-700/50 uppercase tracking-widest text-center whitespace-nowrap">
                    Performance
                  </th>
                  <th className="px-6 py-5 text-xs font-bold text-primary-700/50 uppercase tracking-widest text-right whitespace-nowrap">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-100 font-medium">
                {filtered.map((student) => (
                  <tr key={student.id} className="hover:bg-primary-50/50 transition-colors group">
                    <td className="pl-6 pr-2 py-5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(student.id)}
                        onChange={() => toggleSelectOne(student.id)}
                        aria-label={`Select ${student.full_name || student.email}`}
                        className="w-4 h-4 rounded accent-primary-800 cursor-pointer"
                      />
                    </td>
                    <td className="px-6 py-5">
                      <Link href={`/admin/students/${student.id}`} className="flex items-center gap-4 group/name w-fit">
                        <div className="w-11 h-11 rounded-2xl bg-primary-100 flex items-center justify-center text-primary-800 font-black shadow-sm group-hover/name:scale-105 transition-transform shrink-0">
                          {student.full_name?.charAt(0) || 'S'}
                        </div>
                        <div>
                          <p className="font-bold text-primary-900 uppercase tracking-tight text-sm flex items-center gap-2 group-hover/name:underline">
                            {student.full_name || 'Unnamed Scholar'}
                            {student.verification_status === 'verified' && (
                              <ShieldCheck size={14} className="text-emerald-500 fill-emerald-500/10" />
                            )}
                          </p>
                          <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest flex items-center gap-1.5 mt-0.5">
                            <Mail size={10} /> {student.email}
                            {student.reg_no && <span className="text-primary-500">• {student.reg_no}</span>}
                          </p>
                          {student.school_name && (
                            <p className="text-[9px] text-emerald-700 font-black uppercase tracking-widest flex items-center gap-1 mt-1 italic">
                              <Building2 size={10} /> {student.school_name}
                              {student.school_type ? ` (${student.school_type})` : ''}
                            </p>
                          )}
                        </div>
                      </Link>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1.5">
                        <div
                          className={cn(
                            'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border',
                            student.scholarship_status === 'withdrawn'
                              ? 'bg-red-50 text-red-600 border-red-100'
                              : student.scholarship_status === 'grace_period'
                                ? 'bg-amber-50 text-amber-600 border-amber-100'
                                : 'bg-emerald-50 text-emerald-600 border-emerald-100'
                          )}
                        >
                          <ShieldCheck size={10} />
                          {(student.scholarship_status || 'active').replace('_', ' ')}
                        </div>
                        <p className="text-[10px] text-primary-400 font-bold uppercase tracking-widest ml-1">
                          Class of {student.admission_year || 'N/A'}
                        </p>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <div
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest',
                          student.verification_status === 'verified'
                            ? 'bg-emerald-50 text-emerald-600'
                            : student.verification_status === 'submitted'
                              ? 'bg-primary-50 text-primary-800 animate-pulse'
                              : student.verification_status === 'rejected'
                                ? 'bg-red-50 text-red-600'
                                : 'bg-gray-100 text-gray-500'
                        )}
                      >
                        {student.verification_status === 'verified' ? (
                          <CheckCircle2 size={12} />
                        ) : student.verification_status === 'submitted' ? (
                          <Clock size={12} />
                        ) : student.verification_status === 'rejected' ? (
                          <XCircle size={12} />
                        ) : (
                          <AlertCircle size={12} />
                        )}
                        {student.verification_status || 'PENDING'}
                      </div>
                    </td>
                    <td className="px-6 py-5 text-center">
                      <span
                        className={cn(
                          'px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest',
                          student.performance_status === 'verified'
                            ? 'bg-emerald-100/50 text-emerald-700'
                            : student.performance_status === 'submitted'
                              ? 'bg-primary-100/50 text-primary-900'
                              : student.performance_status === 'requested'
                                ? 'bg-amber-100/50 text-amber-700 animate-pulse'
                                : 'bg-gray-100/50 text-gray-500'
                        )}
                      >
                        {student.performance_status || 'NONE'}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => handleToggleMenu(e, student)}
                        aria-label={`Actions for ${student.full_name || student.email}`}
                        aria-expanded={openMenu?.student.id === student.id}
                        className={cn(
                          'inline-flex items-center justify-center p-2.5 rounded-xl transition-all ml-auto',
                          openMenu?.student.id === student.id
                            ? 'bg-primary-800 text-white shadow-sm'
                            : 'text-primary-400 hover:bg-primary-50 hover:text-primary-800'
                        )}
                      >
                        <MoreVertical size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Row Actions Dropdown */}
      <AnimatePresence>
        {openMenu && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpenMenu(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: openMenu.openUp ? 6 : -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: openMenu.openUp ? 6 : -6 }}
              transition={{ duration: 0.12 }}
              style={{
                position: 'fixed',
                right: openMenu.right,
                ...(openMenu.openUp ? { bottom: window.innerHeight - openMenu.top } : { top: openMenu.top })
              }}
              className="z-50 w-60 bg-white rounded-2xl border border-primary-100 shadow-2xl p-2 space-y-1"
            >
              <Link
                href={`/admin/students/${openMenu.student.id}`}
                onClick={() => setOpenMenu(null)}
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold text-primary-900 hover:bg-primary-50 transition-colors"
              >
                <span className="flex items-center gap-3">
                  <Eye size={15} className="text-primary-500" />
                  View Full Profile
                </span>
                <ArrowUpRight size={13} className="text-primary-400" />
              </Link>

              {openMenu.student.verification_status === 'submitted' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudent(openMenu.student)
                    setIsVerifyModalOpen(true)
                    setOpenMenu(null)
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-emerald-700 hover:bg-emerald-50 transition-colors text-left"
                >
                  <ShieldCheck size={15} />
                  Review Verification Docs
                </button>
              )}

              {openMenu.student.performance_status === 'submitted' && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStudent(openMenu.student)
                    setIsPerformanceModalOpen(true)
                    setOpenMenu(null)
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-primary-900 hover:bg-primary-50 transition-colors text-left"
                >
                  <TrendingUp size={15} className="text-primary-700" />
                  Review Performance
                </button>
              )}

              <button
                type="button"
                disabled={Boolean(openMenu.student.is_performance_requested)}
                onClick={() => {
                  setSelectedStudent(openMenu.student)
                  setIsRequestModalOpen(true)
                  setOpenMenu(null)
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-primary-900 hover:bg-primary-50 transition-colors text-left disabled:opacity-40 disabled:pointer-events-none"
              >
                <Send size={15} className="text-amber-600" />
                {openMenu.student.is_performance_requested ? 'Performance Already Requested' : 'Request Performance'}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Single Performance Request Modal */}
      <ConfirmModal
        isOpen={isRequestModalOpen}
        onClose={() => !requesting && setIsRequestModalOpen(false)}
        onConfirm={handleRequestPerformance}
        isLoading={requesting}
        title="Request Performance Record"
        description={`Request academic records for ${selectedStudent?.full_name || selectedStudent?.email}. They will receive an email and dashboard alert.`}
        confirmText="Send Request"
        type="info"
      />

      {/* Bulk Performance Request Modal */}
      <ConfirmModal
        isOpen={isBulkConfirmOpen}
        onClose={() => !bulkRequesting && setIsBulkConfirmOpen(false)}
        onConfirm={handleBulkRequestPerformance}
        isLoading={bulkRequesting}
        title="Bulk Performance Request"
        description={`Send academic performance update requests and email notifications to ${selectedIds.length} selected scholar(s)?`}
        confirmText={`Request (${selectedIds.length})`}
        type="info"
      />

      {/* Verification Review Modal */}
      <VerificationModal
        isOpen={isVerifyModalOpen}
        onClose={() => setIsVerifyModalOpen(false)}
        onApprove={() => handleVerifyAction(true)}
        onReject={(feedback) => handleVerifyAction(false, feedback)}
        student={selectedStudent}
        isLoading={verifying}
      />

      {/* Performance Review Modal */}
      <PerformanceReviewModal
        isOpen={isPerformanceModalOpen}
        onClose={() => setIsPerformanceModalOpen(false)}
        onApprove={() => handlePerformanceAction(true)}
        onReject={(feedback) => handlePerformanceAction(false, feedback)}
        student={selectedStudent}
        isLoading={verifying}
      />
    </div>
  )
}
