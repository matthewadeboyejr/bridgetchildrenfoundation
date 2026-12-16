'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Search,
  Filter,
  Mail,
  Loader2,
  ShieldCheck,
  FileText,
  Clock,
  Eye,
  CheckCircle2,
  XCircle,
  Building2,
  X,
  MoreVertical,
  RefreshCw,
  Copy
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'
import CandidateReviewModal from '@/components/admin/CandidateReviewModal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { approveCandidateToStudent, updateCandidateStatus, inviteCandidate, reinviteCandidate } from '@/app/actions/admin'
import { toast } from 'sonner'

import OnboardingTour from '@/components/shared/OnboardingTour'
import { fullMasterTour } from '@/constants/platformTours'

interface Candidate {
  id: string
  invite_token?: string | null
  email: string | null
  full_name: string | null
  contact_number?: string | null
  school_name?: string | null
  school_type?: string | null
  current_class?: string | null
  status: string
  documents_url?: string[] | null
  created_at: string
  [key: string]: unknown
}

export default function AdminCandidates() {
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedCandidate, setSelectedCandidate] = useState<Candidate | null>(null)
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false)
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [inviteForm, setInviteForm] = useState({ email: '', fullName: '' })
  const [openMenu, setOpenMenu] = useState<{ candidate: Candidate; top: number; right: number; openUp: boolean } | null>(null)
  const [reinviteTarget, setReinviteTarget] = useState<Candidate | null>(null)
  const [reinviting, setReinviting] = useState(false)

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

  const handleToggleMenu = (e: React.MouseEvent<HTMLButtonElement>, candidate: Candidate) => {
    if (openMenu?.candidate.id === candidate.id) {
      setOpenMenu(null)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < 180
    setOpenMenu({
      candidate,
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      right: window.innerWidth - rect.right,
      openUp
    })
  }

  const handleCopyInviteLink = async (candidate: Candidate) => {
    setOpenMenu(null)
    if (!candidate.invite_token) {
      toast.error('No invitation token found for this candidate')
      return
    }
    const link = `${window.location.origin}/onboard/${candidate.invite_token}`
    try {
      await navigator.clipboard.writeText(link)
      toast.success('Invitation link copied to clipboard')
    } catch {
      toast.error('Failed to copy link')
    }
  }

  const handleReinviteConfirm = async () => {
    if (!reinviteTarget) return
    setReinviting(true)
    try {
      const result = await reinviteCandidate(reinviteTarget.id)
      if (result.success) {
        if (result.warning) {
          toast.warning(result.warning, { duration: 10000 })
        } else {
          toast.success(`Invitation email sent to ${reinviteTarget.email}`)
        }
        await fetchCandidates()
        setReinviteTarget(null)
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to re-invite candidate')
    } finally {
      setReinviting(false)
    }
  }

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
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Invitation failed')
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
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Approval failed')
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!selectedCandidate) return
    setProcessing(true)
    try {
      await updateCandidateStatus(selectedCandidate.id, 'ineligible')
      toast.success('Candidate status updated to ineligible')
      await fetchCandidates()
      setIsReviewModalOpen(false)
      setSelectedCandidate(null)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Update failed')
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
          <h1 className="text-3xl font-bold text-primary-900  mb-2 uppercase tracking-tighter italic">Candidate Database</h1>
          <p className="text-primary-700/60  font-medium italic">Review scholarship applications and manage the onboarding pipeline.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            id="tour-invite-btn"
            onClick={() => setIsInviteModalOpen(true)}
            className="flex items-center gap-2 px-5 sm:px-6 py-3 bg-primary-800 text-white rounded-xl font-bold shadow-lg shadow-primary-900/20 hover:bg-primary-900 transition-all active:scale-95 text-sm"
          >
            <Mail size={18} />
            Invite Candidate
          </button>
          <div className="flex items-center gap-2 px-4 py-2 bg-white  border border-primary-100  rounded-xl shadow-sm">
            <Users size={16} className="text-primary-400" />
            <span className="text-xs font-black text-primary-900 ">{stats.total} Total</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50  border border-emerald-100  rounded-xl shadow-sm">
            <CheckCircle2 size={16} className="text-emerald-500" />
            <span className="text-xs font-black text-emerald-700 ">{stats.approved} Approved</span>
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
            className="w-full pl-12 pr-4 py-4 bg-white  border border-primary-100  rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm font-medium transition-all shadow-sm"
          />
        </div>
        <div className="flex items-center gap-2 bg-white  border border-primary-100  rounded-2xl px-4 py-2 shadow-sm">
          <Filter size={18} className="text-primary-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-transparent border-none outline-none text-sm font-bold text-primary-800  appearance-none pr-8 py-2"
          >
            <option value="All">All Statuses</option>
            <option value="invited">Invited</option>
            <option value="pending_review">Pending Review</option>
            <option value="meets_expectations">Approved</option>
            <option value="ineligible">Ineligible</option>
          </select>
        </div>
      </div>

      <div id="tour-candidate-list" className="bg-white  rounded-[2.5rem] border border-primary-100  overflow-hidden shadow-sm min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 gap-4">
            <Loader2 size={40} className="text-primary-500 animate-spin" />
            <p className="text-sm font-bold text-primary-700/40 uppercase tracking-widest italic animate-pulse">Scanning Application Database...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 text-center">
            <FileText size={48} className="text-primary-100 mb-4" />
            <p className="text-primary-900  font-bold text-lg mb-1 italic">No candidates found</p>
            <p className="text-primary-700/60  text-sm italic font-medium">No applications match your current filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-primary-100  bg-primary-50/30 font-bold">
                  <th className="px-8 py-6 text-xs font-black text-primary-700/50  uppercase tracking-widest">Candidate Info</th>
                  <th className="px-8 py-6 text-xs font-black text-primary-700/50  uppercase tracking-widest">Institution</th>
                  <th className="px-8 py-6 text-xs font-black text-primary-700/50  uppercase tracking-widest text-center">Status</th>
                  <th className="px-8 py-6 text-xs font-black text-primary-700/50  uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-100  font-medium">
                {filtered.map((candidate) => (
                  <motion.tr
                    key={candidate.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-primary-50/50  transition-colors group"
                  >
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-primary-100  flex items-center justify-center text-primary-800  font-black shadow-sm group-hover:scale-110 transition-transform">
                          {candidate.full_name?.charAt(0) || 'C'}
                        </div>
                        <div>
                          <p className="font-bold text-primary-900  uppercase tracking-tight text-sm">
                            {candidate.full_name || 'Invited User'}
                          </p>
                          <p className="text-[10px] text-primary-700/50  font-bold uppercase tracking-widest mt-0.5">
                            {candidate.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2 text-primary-700 ">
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
                        type="button"
                        onClick={(e) => handleToggleMenu(e, candidate)}
                        aria-label={`Actions for ${candidate.full_name || candidate.email}`}
                        aria-expanded={openMenu?.candidate.id === candidate.id}
                        className={cn(
                          "inline-flex items-center justify-center p-2.5 rounded-xl transition-all ml-auto",
                          openMenu?.candidate.id === candidate.id
                            ? "bg-primary-800 text-white shadow-sm"
                            : "text-primary-400 hover:bg-primary-50 hover:text-primary-800"
                        )}
                      >
                        <MoreVertical size={18} />
                      </button>
                    </td>
                  </motion.tr>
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
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpenMenu(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: openMenu.openUp ? 6 : -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: openMenu.openUp ? 6 : -6 }}
              transition={{ duration: 0.12 }}
              style={{
                position: 'fixed',
                right: openMenu.right,
                ...(openMenu.openUp
                  ? { bottom: window.innerHeight - openMenu.top }
                  : { top: openMenu.top }),
              }}
              className="z-50 w-56 bg-white rounded-2xl border border-primary-100 shadow-2xl p-2 space-y-1"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedCandidate(openMenu.candidate)
                  setIsReviewModalOpen(true)
                  setOpenMenu(null)
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-primary-900 hover:bg-primary-50 transition-colors text-left"
              >
                <Eye size={15} className="text-primary-500" />
                Review Candidate
              </button>

              {openMenu.candidate.status !== 'meets_expectations' && (
                <button
                  type="button"
                  onClick={() => {
                    setReinviteTarget(openMenu.candidate)
                    setOpenMenu(null)
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-primary-900 hover:bg-primary-50 transition-colors text-left"
                >
                  <RefreshCw size={15} className="text-emerald-600" />
                  {openMenu.candidate.status === 'invited' ? 'Resend Invitation' : 'Re-invite Candidate'}
                </button>
              )}

              {openMenu.candidate.status === 'invited' && openMenu.candidate.invite_token && (
                <button
                  type="button"
                  onClick={() => handleCopyInviteLink(openMenu.candidate)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-primary-900 hover:bg-primary-50 transition-colors text-left"
                >
                  <Copy size={15} className="text-primary-400" />
                  Copy Invite Link
                </button>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={Boolean(reinviteTarget)}
        onClose={() => !reinviting && setReinviteTarget(null)}
        onConfirm={handleReinviteConfirm}
        isLoading={reinviting}
        type="info"
        title={reinviteTarget?.status === 'invited' ? 'Resend Invitation' : 'Re-invite Candidate'}
        description={
          reinviteTarget?.status === 'invited'
            ? `Resend the scholarship onboarding invitation email to ${reinviteTarget?.email}?`
            : `Reset ${reinviteTarget?.full_name || reinviteTarget?.email}'s status to Invited and send a fresh onboarding link?`
        }
        confirmText={reinviteTarget?.status === 'invited' ? 'Resend Email' : 'Send New Invite'}
      />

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
            className="relative w-full max-w-lg bg-white  rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-8 border-b border-primary-100  flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-800 rounded-xl">
                  <Mail className="text-white" size={20} />
                </div>
                <h2 className="text-xl font-bold text-primary-900  uppercase tracking-tight italic">New Candidate</h2>
              </div>
              <button onClick={() => setIsInviteModalOpen(false)} className="p-2 hover:bg-primary-50  rounded-xl transition-colors">
                <X size={20} className="text-primary-400" />
              </button>
            </div>

            <form onSubmit={handleInvite} className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-primary-700/50 uppercase tracking-widest ml-1">Full Name (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. John Doe"
                  value={inviteForm.fullName}
                  onChange={(e) => setInviteForm(prev => ({ ...prev, fullName: e.target.value }))}
                  className="w-full px-5 py-4 bg-primary-50  border border-primary-100  rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 transition-all font-medium"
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
                  className="w-full px-5 py-4 bg-primary-50  border border-primary-100  rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 transition-all font-medium"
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
