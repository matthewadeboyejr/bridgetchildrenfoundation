'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Users,
  Search,
  Filter,
  Download,
  Mail,
  Loader2,
  ChevronRight,
  ShieldCheck,
  FileText,
  AlertCircle,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  Building2,
  GraduationCap,
  X,
  Zap,
  TrendingUp,
  Info
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import CandidateReviewModal from '@/components/admin/CandidateReviewModal'
import { approveCandidateToStudent, updateCandidateStatus, inviteCandidate } from '@/app/actions/admin'
import { toast } from 'sonner'

import OnboardingTour from '@/components/shared/OnboardingTour'
import { fullMasterTour } from '@/constants/platformTours'

export default function AdminCandidates() {
  const [candidates, setCandidates] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null)
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false)
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [inviteForm, setInviteForm] = useState({ email: '', fullName: '' })

  const supabase = createClient()

  const fetchCandidates = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('scholarship_candidates')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching candidates:', error)
      toast.error('Failed to load candidates')
    } else {
      setCandidates(data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchCandidates()
  }, [])

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setProcessing(true)
    try {
      const result = await inviteCandidate(inviteForm.email, inviteForm.fullName)
      if (result.success) {
        if (result.warning) {
          toast.warning(result.warning)
        } else {
          toast.success('Invitation sent successfully!')
        }
        setInviteForm({ email: '', fullName: '' })
        setIsInviteModalOpen(false)
        await fetchCandidates()
      }
    } catch (error: any) {
      toast.error(error.message || 'Invitation failed')
    } finally {
      setProcessing(false)
    }
  }

  const handleApprove = async () => {
    if (!selectedCandidate) return
    setProcessing(true)
    try {
      const result = await approveCandidateToStudent(selectedCandidate.id)
      if (result.success) {
        if (result.warning) {
          toast.warning(`${result.warning} Temporary Password`, { duration: 10000 })
        } else {
          toast.success('Candidate approved! A welcome email with login details has been sent to the student.')
        }
        await fetchCandidates()
        setIsReviewModalOpen(false)
        setSelectedCandidate(null)
      }
    } catch (error: any) {
      toast.error(error.message || 'Approval failed')
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async (feedback: string) => {
    if (!selectedCandidate) return
    setProcessing(true)
    try {
      await updateCandidateStatus(selectedCandidate.id, 'ineligible', feedback)
      toast.success('Candidate status updated to ineligible')
      await fetchCandidates()
      setIsReviewModalOpen(false)
      setSelectedCandidate(null)
    } catch (error: any) {
      toast.error(error.message || 'Update failed')
    } finally {
      setProcessing(false)
    }
  }

  const filtered = candidates.filter(c => {
    const matchesSearch =
      c.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.school_name?.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus = statusFilter === 'All' || c.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const stats = {
    total: candidates.length,
    pending: candidates.filter(c => c.status === 'pending_review').length,
    invited: candidates.filter(c => c.status === 'invited').length,
    approved: candidates.filter(c => c.status === 'meets_expectations').length
  }

  return (
    <div className="space-y-8">
      <OnboardingTour steps={fullMasterTour} tourKey="admin-tour" />

      <div id="tour-candidate-db" className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-primary-900 dark:text-white mb-2 uppercase tracking-tighter italic">Candidate Database</h1>
          <p className="text-primary-700/60 dark:text-primary-300/60 font-medium italic">Review scholarship applications and manage the onboarding pipeline.</p>
        </div>
        <div className="flex gap-3">
          <button
            id="tour-invite-btn"
            onClick={() => setIsInviteModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-primary-800 text-white rounded-xl font-bold shadow-lg shadow-primary-900/20 hover:bg-primary-900 transition-all active:scale-95"
          >
            <Mail size={18} />
            Invite Candidate
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-primary-900/40 border border-primary-100 dark:border-primary-800 rounded-xl shadow-sm">
            <Users size={16} className="text-primary-400" />
            <span className="text-xs font-black text-primary-900 dark:text-white">{stats.total} Total</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900 rounded-xl shadow-sm">
            <CheckCircle2 size={16} className="text-emerald-500" />
            <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">{stats.approved} Approved</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative grow">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={20} />
          <input
            type="text"
            placeholder="Search by name, email or school..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-white dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm font-medium transition-all shadow-sm"
          />
        </div>
        <div className="flex items-center gap-2 bg-white dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl px-4 py-2 shadow-sm">
          <Filter size={18} className="text-primary-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent border-none outline-none text-sm font-bold text-primary-800 dark:text-primary-200 appearance-none pr-8 py-2"
          >
            <option value="All">All Statuses</option>
            <option value="invited">Invited</option>
            <option value="pending_review">Pending Review</option>
            <option value="meets_expectations">Approved</option>
            <option value="ineligible">Ineligible</option>
          </select>
        </div>
      </div>

      <div id="tour-candidate-list" className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 overflow-hidden shadow-sm min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 gap-4">
            <Loader2 size={40} className="text-primary-500 animate-spin" />
            <p className="text-sm font-bold text-primary-700/40 uppercase tracking-widest italic animate-pulse">Scanning Application Database...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 text-center">
            <FileText size={48} className="text-primary-100 mb-4" />
            <p className="text-primary-900 dark:text-white font-bold text-lg mb-1 italic">No candidates found</p>
            <p className="text-primary-700/60 dark:text-primary-300/60 text-sm italic font-medium">No applications match your current filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-primary-100 dark:border-primary-800 bg-primary-50/30 font-bold">
                  <th className="px-8 py-6 text-xs font-black text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest">Candidate Info</th>
                  <th className="px-8 py-6 text-xs font-black text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest">Institution</th>
                  <th className="px-8 py-6 text-xs font-black text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest text-center">Status</th>
                  <th className="px-8 py-6 text-xs font-black text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-100 dark:divide-primary-800 font-medium">
                {filtered.map((candidate) => (
                  <motion.tr
                    key={candidate.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-colors group"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-primary-100 dark:bg-primary-800 flex items-center justify-center text-primary-800 dark:text-primary-400 font-black shadow-sm group-hover:scale-110 transition-transform">
                          {candidate.full_name?.charAt(0) || 'C'}
                        </div>
                        <div>
                          <p className="font-bold text-primary-900 dark:text-white uppercase tracking-tight text-sm">
                            {candidate.full_name || 'Invited User'}
                          </p>
                          <p className="text-[10px] text-primary-700/50 dark:text-primary-300/50 font-bold uppercase tracking-widest mt-0.5">
                            {candidate.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2 text-primary-700 dark:text-primary-300">
                        <Building2 size={14} className="text-primary-400" />
                        <span className="text-xs font-bold uppercase italic tracking-tight">{candidate.school_name || 'Not Provided'}</span>
                      </div>
                      <p className="text-[9px] text-primary-400 uppercase tracking-widest font-bold mt-1 ml-6">{candidate.current_class || 'N/A'}</p>
                    </td>
                    <td className="px-8 py-6 text-center">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1.5",
                        candidate.status === 'meets_expectations' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' :
                          candidate.status === 'pending_review' ? 'bg-amber-50 text-amber-600 border border-amber-100 animate-pulse' :
                            candidate.status === 'invited' ? 'bg-primary-50 text-primary-800 border border-primary-100' :
                              'bg-red-50 text-red-600 border border-red-100'
                      )}>
                        {candidate.status === 'meets_expectations' ? <CheckCircle2 size={12} /> :
                          candidate.status === 'pending_review' ? <Clock size={12} /> :
                            candidate.status === 'invited' ? <Clock size={12} /> :
                              <XCircle size={12} />}
                        {candidate.status === 'meets_expectations' ? 'Approved' :
                          candidate.status === 'pending_review' ? 'In Review' :
                            candidate.status === 'invited' ? 'Invited' : 'Rejected'}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedCandidate(candidate)
                          setIsReviewModalOpen(true)
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 bg-primary-800 text-white rounded-xl text-[10px] font-black uppercase hover:bg-primary-900 transition-all shadow-sm ml-auto"
                      >
                        <Eye size={12} />
                        Review
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <CandidateReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => setIsReviewModalOpen(false)}
        onApprove={handleApprove}
        onReject={handleReject}
        candidate={selectedCandidate}
        isLoading={processing}
      />

      {/* Invite Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-primary-950/60 backdrop-blur-sm" onClick={() => setIsInviteModalOpen(false)} />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative w-full max-w-lg bg-white dark:bg-primary-900 rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-8 border-b border-primary-100 dark:border-primary-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-800 rounded-xl">
                  <Mail className="text-white" size={20} />
                </div>
                <h2 className="text-xl font-bold text-primary-900 dark:text-white uppercase tracking-tight italic">New Candidate</h2>
              </div>
              <button onClick={() => setIsInviteModalOpen(false)} className="p-2 hover:bg-primary-50 dark:hover:bg-primary-800 rounded-xl transition-colors">
                <X size={20} className="text-primary-400" />
              </button>
            </div>

            <form onSubmit={handleInvite} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-primary-700/50 uppercase tracking-widest ml-1">Full Name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. John Doe"
                  value={inviteForm.fullName}
                  onChange={(e) => setInviteForm(prev => ({ ...prev, fullName: e.target.value }))}
                  className="w-full px-5 py-4 bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 transition-all font-medium"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-primary-700/50 uppercase tracking-widest ml-1">Email Address</label>
                <input
                  required
                  type="email"
                  placeholder="john@example.com"
                  value={inviteForm.email}
                  onChange={(e) => setInviteForm(prev => ({ ...prev, email: e.target.value }))}
                  className="w-full px-5 py-4 bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 transition-all font-medium"
                />
              </div>

              <div className="pt-4 flex flex-col gap-4 text-center">
                <button
                  type="submit"
                  disabled={processing}
                  className="w-full py-5 bg-primary-800 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs hover:bg-primary-900 shadow-xl shadow-primary-900/20 flex items-center justify-center gap-3 disabled:opacity-50"
                >
                  {processing ? <Loader2 size={18} className="animate-spin" /> : <ShieldCheck size={18} />}
                  Send Invitation Link
                </button>
                <p className="text-[10px] text-primary-700/40 font-bold italic">This will generate a unique onboarding token and email it to the candidate.</p>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  )
}
