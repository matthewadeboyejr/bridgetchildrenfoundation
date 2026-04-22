'use client'

import {
  Search,
  Eye,
  Download,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Phone,
  School,
  GraduationCap,
  ChevronRight,
  UserPlus,
  Mail,
  ClipboardCheck,
  User
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { acceptStudent, rejectStudent } from '@/app/actions/admin'
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { toast } from 'sonner'

export default function AdminApplications() {
  const [registrations, setRegistrations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStudent, setSelectedStudent] = useState<any>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [isRegistering, setIsRegistering] = useState(false)
  const [showRegisterModal, setShowRegisterModal] = useState(false)

  // Registration Form State
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    school_name: '',
    current_class: '',
    interest_in_science: '',
    number_of_student_in_class: '',
    last_class_position: ''
  })

  // Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean,
    studentId: string | null,
    action: 'accept' | 'reject'
  }>({
    isOpen: false,
    studentId: null,
    action: 'accept'
  })

  const [errorModal, setErrorModal] = useState<{
    isOpen: boolean,
    message: string
  }>({
    isOpen: false,
    message: ''
  })

  const supabase = createClient()

  const classes = ['JSS1', 'JSS2', 'JSS3', 'SS1', 'SS2', 'SS3']
  const interestInScience = ['Yes', 'No']
  const classPositions = ['1st', '2nd', '3rd', 'Top 5', 'Top 10', 'Top 20', 'Others']

  const fetchRegistrations = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('quiz_registrations')
      .select('*')
      .order('created_at', { ascending: false })

    if (data) setRegistrations(data)
    setLoading(false)
  }

  useEffect(() => {
    fetchRegistrations()
  }, [])

  const triggerConfirm = (id: string, action: 'accept' | 'reject') => {
    setConfirmModal({
      isOpen: true,
      studentId: id,
      action
    })
  }

  const handleAction = async () => {
    const { studentId, action } = confirmModal
    if (!studentId) return

    setConfirmModal(prev => ({ ...prev, isOpen: false }))
    setProcessingId(studentId)

    try {
      if (action === 'accept') {
        await acceptStudent(studentId)
      } else {
        await rejectStudent(studentId)
      }
      await fetchRegistrations()
    } catch (err: any) {
      setErrorModal({
        isOpen: true,
        message: err.message || 'An unexpected error occurred during the invitation process.'
      })
    } finally {
      setProcessingId(null)
    }
  }

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsRegistering(true)

    try {
      const { error: submitError } = await supabase
        .from('quiz_registrations')
        .insert([formData])

      if (submitError) throw submitError

      toast.success('Student registered successfully!')
      setShowRegisterModal(false)
      setFormData({
        full_name: '',
        email: '',
        phone: '',
        school_name: '',
        current_class: '',
        interest_in_science: '',
        number_of_student_in_class: '',
        last_class_position: ''
      })
      await fetchRegistrations()
    } catch (err: any) {
      toast.error(err.message || 'Failed to register student')
    } finally {
      setIsRegistering(false)
    }
  }

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const filtered = registrations.filter(r =>
    r.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.school_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-primary-900 dark:text-white mb-2 uppercase tracking-tighter">Quiz Registry</h1>
          <p className="text-primary-700/60 dark:text-primary-300/60">Review and manage students registered for the qualifying quiz.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowRegisterModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-primary-800 text-white rounded-xl font-bold shadow-xl hover:bg-primary-900 transition-all"
          >
            <UserPlus size={18} />
            Register Student
          </button>
          <button className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800 rounded-xl text-primary-700 dark:text-primary-300 font-bold shadow-sm hover:bg-primary-50 transition-all">
            <Download size={18} />
            Export Registry
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative grow">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={20} />
          <input
            type="text"
            placeholder="Search by student name, school, or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 overflow-hidden shadow-sm min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 gap-4">
            <Loader2 size={40} className="text-primary-500 animate-spin" />
            <p className="text-sm font-bold text-primary-700/40 uppercase tracking-widest">Fetching Registrations...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 text-center">
            <p className="text-primary-900 dark:text-white font-bold text-lg mb-1">No registrations found</p>
            <p className="text-primary-700/60 dark:text-primary-300/60 text-sm">Try adjusting your search criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-primary-100 dark:border-primary-800">
                  <th className="px-8 py-6 text-xs font-bold text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest">Student</th>
                  <th className="px-8 py-6 text-xs font-bold text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest">School</th>
                  <th className="px-8 py-6 text-xs font-bold text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest">Class / Rank</th>
                  <th className="px-8 py-6 text-xs font-bold text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest text-center">Status</th>
                  <th className="px-8 py-6 text-xs font-bold text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-100 dark:divide-primary-800">
                {filtered.map((r) => (
                  <motion.tr
                    key={r.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-colors group"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-800 flex items-center justify-center text-primary-800 font-extrabold shadow-sm">
                          {r.full_name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-primary-900 dark:text-white uppercase tracking-tight group-hover:text-primary-800 transition-colors text-sm">{r.full_name}</p>
                          <p className="text-[10px] text-primary-700/50 dark:text-primary-300/50 font-bold uppercase tracking-widest">{r.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className="text-sm font-bold text-primary-900 dark:text-white group-hover:text-primary-800 transition-colors uppercase tracking-tight">{r.school_name}</span>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-primary-800 uppercase tabular-nums">{r.current_class}</span>
                        <span className="text-[10px] text-primary-500 font-bold uppercase tracking-widest">{r.last_class_position} of {r.number_of_student_in_class}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={cn(
                        "px-3 py-1 text-[10px] font-black rounded-lg border uppercase tracking-widest inline-flex items-center gap-1.5",
                        r.status === 'pending' ? "bg-amber-50 text-amber-700 border-amber-100" :
                          r.status === 'accepted' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                            "bg-red-50 text-red-700 border-red-100"
                      )}>
                        {r.status === 'pending' && <Clock size={10} />}
                        {r.status === 'accepted' && <CheckCircle2 size={10} />}
                        {r.status === 'rejected' && <XCircle size={10} />}
                        {r.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {processingId === r.id ? (
                          <Loader2 size={18} className="text-primary-500 animate-spin mr-4" />
                        ) : r.status === 'pending' ? (
                          <>
                            <button
                              onClick={() => triggerConfirm(r.id, 'accept')}
                              className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all shadow-sm"
                            >
                              <CheckCircle2 size={18} />
                            </button>
                            <button
                              onClick={() => triggerConfirm(r.id, 'reject')}
                              className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all shadow-sm"
                            >
                              <XCircle size={18} />
                            </button>
                          </>
                        ) : null}
                        <button
                          onClick={() => setSelectedStudent(r)}
                          className="p-2.5 bg-primary-50 dark:bg-primary-950 text-primary-800 rounded-xl transition-all hover:bg-primary-800 hover:text-white shadow-sm"
                        >
                          <Eye size={18} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Manual Registration Modal */}
      <AnimatePresence>
        {showRegisterModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isRegistering && setShowRegisterModal(false)}
              className="absolute inset-0 bg-primary-950/40 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white dark:bg-primary-900 w-full max-w-4xl rounded-[3rem] overflow-hidden shadow-2xl border border-white/20 max-h-[90vh] overflow-y-auto"
            >
              <div className="p-10 space-y-8">
                <div className="flex justify-between items-start">
                  <div>
                    <h2 className="text-3xl font-black text-primary-900 dark:text-white tracking-tighter uppercase italic">Register New Student</h2>
                    <p className="text-primary-700/60 dark:text-primary-300/60 text-sm font-medium italic">Manually add a student to the quiz registry.</p>
                  </div>
                  <button
                    onClick={() => setShowRegisterModal(false)}
                    className="p-2 bg-primary-50 dark:bg-primary-950 text-primary-400 rounded-full hover:bg-primary-100"
                  >
                    <XCircle size={24} />
                  </button>
                </div>

                <form onSubmit={handleRegisterSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Full Name</label>
                    <div className="relative">
                      <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" />
                      <input
                        required
                        type="text"
                        name="full_name"
                        value={formData.full_name}
                        onChange={handleFormChange}
                        placeholder="John Doe"
                        className="w-full bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Email Address</label>
                    <div className="relative">
                      <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" />
                      <input
                        required
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleFormChange}
                        placeholder="john@example.com"
                        className="w-full bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Phone Number</label>
                    <div className="relative">
                      <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" />
                      <input
                        required
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleFormChange}
                        placeholder="+234 ..."
                        className="w-full bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">School Name</label>
                    <div className="relative">
                      <School size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" />
                      <input
                        required
                        type="text"
                        name="school_name"
                        value={formData.school_name}
                        onChange={handleFormChange}
                        placeholder="School Name"
                        className="w-full bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Current Class</label>
                    <div className="relative">
                      <GraduationCap size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" />
                      <select
                        required
                        name="current_class"
                        value={formData.current_class}
                        onChange={handleFormChange}
                        className="w-full bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm appearance-none"
                      >
                        <option value="">Select Class</option>
                        {classes.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Last Class Position</label>
                    <div className="relative">
                      <ClipboardCheck size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" />
                      <select
                        required
                        name="last_class_position"
                        value={formData.last_class_position}
                        onChange={handleFormChange}
                        className="w-full bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm appearance-none"
                      >
                        <option value="">Select Position</option>
                        {classPositions.map(p => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Total Students</label>
                    <div className="relative">
                      <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" />
                      <input
                        required
                        type="text"
                        name="number_of_student_in_class"
                        value={formData.number_of_student_in_class}
                        onChange={handleFormChange}
                        placeholder="e.g. 45"
                        className="w-full bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Interested in Science</label>
                    <div className="relative">
                      <GraduationCap size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" />
                      <select
                        required
                        name="interest_in_science"
                        value={formData.interest_in_science}
                        onChange={handleFormChange}
                        className="w-full bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm appearance-none"
                      >
                        <option value="">Select Level</option>
                        {interestInScience.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="md:col-span-2 pt-6 flex gap-4">
                    <button
                      type="button"
                      disabled={isRegistering}
                      onClick={() => setShowRegisterModal(false)}
                      className="grow py-4 bg-primary-50 dark:bg-primary-950 text-primary-800 font-bold rounded-2xl hover:bg-primary-100 transition-all border border-primary-100 dark:border-primary-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isRegistering}
                      className="grow py-4 bg-primary-800 text-white font-bold rounded-2xl hover:bg-primary-900 shadow-xl shadow-primary-900/10 transition-all flex items-center justify-center gap-2"
                    >
                      {isRegistering ? <Loader2 size={20} className="animate-spin" /> : <><UserPlus size={18} /> Register Student</>}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-primary-950/40 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-primary-900 w-full max-w-2xl rounded-[3rem] overflow-hidden shadow-2xl border border-white/20"
          >
            <div className="p-10 space-y-8">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-6">
                  <div className="w-20 h-20 rounded-3xl bg-primary-100 dark:bg-primary-800 flex items-center justify-center text-3xl font-black text-primary-800 shadow-inner">
                    {selectedStudent.full_name.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-3xl font-black text-primary-900 dark:text-white tracking-tighter uppercase">{selectedStudent.full_name}</h2>
                    <p className="text-primary-500 font-bold uppercase tracking-widest text-xs flex items-center gap-2">
                      Candidate ID: <span className="bg-primary-50 dark:bg-primary-950 px-2 py-0.5 rounded border border-primary-100 dark:border-primary-800">{selectedStudent.id.slice(0, 8)}</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="p-2 bg-primary-50 dark:bg-primary-950 text-primary-400 rounded-full hover:bg-primary-100"
                >
                  <XCircle size={24} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-primary-700/40 dark:text-primary-300/40 uppercase tracking-widest flex items-center gap-2">
                      <Phone size={12} /> Contact Details
                    </p>
                    <p className="font-bold text-primary-900 dark:text-white">{selectedStudent.email}</p>
                    <p className="text-sm font-medium text-primary-700/60 dark:text-primary-300/60">{selectedStudent.phone || 'No phone provided'}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-primary-700/40 dark:text-primary-300/40 uppercase tracking-widest flex items-center gap-2">
                      <School size={12} /> Institution
                    </p>
                    <p className="font-bold text-primary-900 dark:text-white uppercase tracking-tight">{selectedStudent.school_name}</p>
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-primary-700/40 dark:text-primary-300/40 uppercase tracking-widest flex items-center gap-2">
                      <GraduationCap size={12} /> Academic Standing
                    </p>
                    <p className="font-bold text-primary-900 dark:text-white">{selectedStudent.current_class}</p>
                    <p className="text-sm font-medium text-primary-700/60 dark:text-primary-300/60">
                      Rank: <span className="text-primary-800 font-bold">{selectedStudent.last_class_position}</span> of {selectedStudent.number_of_student_in_class} students
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-black text-primary-700/40 dark:text-primary-300/40 uppercase tracking-widest flex items-center gap-2">
                      Science Interest
                    </p>
                    <span className={cn(
                      "px-3 py-1 text-[10px] font-black rounded-lg border uppercase",
                      selectedStudent.interest_in_science === 'Yes' ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-gray-50 text-gray-500 border-gray-100"
                    )}>
                      {selectedStudent.interest_in_science}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-8 border-t border-primary-100 dark:border-primary-800 flex gap-4">
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="grow py-4 bg-primary-50 dark:bg-primary-950 text-primary-800 font-bold rounded-2xl hover:bg-primary-100 transition-all"
                >
                  Close Registry View
                </button>
                {selectedStudent.status === 'pending' && (
                  <button
                    onClick={() => { triggerConfirm(selectedStudent.id, 'accept'); setSelectedStudent(null); }}
                    className="grow py-4 bg-primary-800 text-white font-bold rounded-2xl hover:bg-primary-900 shadow-xl shadow-primary-900/10 transition-all flex items-center justify-center gap-2"
                  >
                    Approve for Quiz <ChevronRight size={18} />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Global Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleAction}
        type={confirmModal.action === 'accept' ? 'success' : 'danger'}
        title={confirmModal.action === 'accept' ? 'Approve Student?' : 'Reject Student?'}
        description={
          confirmModal.action === 'accept'
            ? "This will generate an official admission letter and invite the student to the platform."
            : "This will mark the application as rejected and notify the student."
        }
        confirmText={confirmModal.action === 'accept' ? 'Yes, Approve' : 'Yes, Reject'}
      />

      <ConfirmModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, message: '' })}
        onConfirm={() => setErrorModal({ isOpen: false, message: '' })}
        title="Action Failed"
        description={errorModal.message}
        confirmText="Understood"
        type="danger"
        cancelText=""
      />
    </div>
  )
}

function cn(...classes: (string | boolean | undefined | null)[]) {
  return classes.filter(Boolean).join(' ')
}
