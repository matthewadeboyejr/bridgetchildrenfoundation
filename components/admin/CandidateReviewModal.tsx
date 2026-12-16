'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  FileText,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Loader2,
  Building2,
  User,
  Phone,
  MapPin,
  GraduationCap,
  TrendingUp,
  Mail,
  Clock
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { getCandidateDocumentSignedUrls } from '@/app/actions/admin'

interface CandidateReviewModalProps {
  isOpen: boolean
  onClose: () => void
  onApprove: () => void
  onReject: (feedback: string) => void
  candidate: any
  isLoading: boolean
}

export default function CandidateReviewModal({
  isOpen,
  onClose,
  onApprove,
  onReject,
  candidate,
  isLoading
}: CandidateReviewModalProps) {
  const [signedDocs, setSignedDocs] = useState<{ path: string; signedUrl: string }[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)

  useEffect(() => {
    let active = true
    async function loadSignedUrls() {
      if (!isOpen || !candidate?.documents_url?.length) {
        setSignedDocs([])
        return
      }
      setLoadingDocs(true)
      try {
        const urls = await getCandidateDocumentSignedUrls(candidate.documents_url)
        if (active) setSignedDocs(urls)
      } catch (err) {
        console.error('Failed to load candidate documents:', err)
        if (active) setSignedDocs([])
      } finally {
        if (active) setLoadingDocs(false)
      }
    }
    loadSignedUrls()
    return () => { active = false }
  }, [isOpen, candidate])

  if (!candidate) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-8">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-primary-950/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-6xl max-h-[90vh] bg-white  rounded-[2rem] sm:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="p-6 sm:p-8 border-b border-primary-100  flex items-center justify-between bg-primary-50/50 ">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-primary-800 flex items-center justify-center text-white font-black text-xl shadow-lg">
                  {candidate.full_name?.charAt(0) || 'C'}
                </div>
                <div>
                  <h2 className="text-2xl font-black text-primary-900  uppercase tracking-tighter italic">
                    Candidate Review
                  </h2>
                  <p className="text-xs text-primary-700/50  font-bold uppercase tracking-widest">
                    ID: {candidate.id.slice(0, 8)} • Applied {new Date(candidate.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-3 hover:bg-primary-100  rounded-2xl transition-colors text-primary-400"
              >
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-8 lg:p-12">
              <div className="max-w-3xl mx-auto space-y-12">
                <section className="space-y-6">
                  <h4 className="text-xs font-black text-primary-900  uppercase tracking-[0.3em] border-b border-primary-100  pb-3 flex items-center gap-2">
                    <User size={14} className="text-primary-500" />
                    Personal Information
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest">Full Name</p>
                      <p className="text-lg font-bold text-primary-900  uppercase italic">{candidate.full_name}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest">Email Address</p>
                      <p className="text-lg font-bold text-primary-900  lowercase">{candidate.email}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest">Phone / Gender / DOB</p>
                      <p className="font-bold text-primary-900  uppercase">
                        {candidate.contact_number || 'N/A'} • {candidate.gender || 'N/A'} • {candidate.dob || 'N/A'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest">Origin (LGA, State, Town)</p>
                      <p className="font-bold text-primary-900  uppercase italic">
                        {candidate.lga || 'N/A'}, {candidate.state || 'N/A'} • {candidate.home_town || 'N/A'}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest">Guardian / Relationship</p>
                      <p className="font-bold text-primary-900  uppercase italic">
                        {candidate.parent_guardian_name || 'N/A'} ({candidate.guardian_relationship || 'Guardian'}) • {candidate.parent_guardian_phone || 'N/A'}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="space-y-6">
                  <h4 className="text-xs font-black text-primary-900  uppercase tracking-[0.3em] border-b border-primary-100  pb-3 flex items-center gap-2">
                    <Building2 size={14} className="text-primary-500" />
                    Academic Background
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest">Institution ({candidate.school_type || 'N/A'})</p>
                      <p className="text-lg font-bold text-primary-900  uppercase italic">{candidate.school_name}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest">Current Class/Level</p>
                      <p className="font-bold text-primary-900  uppercase">{candidate.current_class}</p>
                    </div>
                  </div>
                </section>

                <section className="space-y-6">
                  <h4 className="text-xs font-black text-primary-900  uppercase tracking-[0.3em] border-b border-primary-100  pb-3 flex items-center gap-2">
                    <MapPin size={14} className="text-primary-500" />
                    Residential Address
                  </h4>
                  <p className="text-base font-medium text-primary-800  leading-relaxed italic">
                    {candidate.permanent_address || 'No address provided'}
                  </p>
                </section>

                {/* Documents Section - Only shown if documents exist */}
                {candidate.documents_url && candidate.documents_url.length > 0 && (
                  <section className="space-y-6 pt-4">
                    <h4 className="text-xs font-black text-primary-900  uppercase tracking-[0.3em] border-b border-primary-100  pb-3 flex items-center gap-2">
                      <FileText size={14} className="text-primary-500" />
                      Submitted Documents ({candidate.documents_url.length})
                    </h4>
                    {loadingDocs ? (
                      <div className="flex items-center justify-center py-12 gap-3 text-primary-500">
                        <Loader2 size={20} className="animate-spin" />
                        <span className="text-xs font-bold uppercase tracking-widest">Decrypting Document Links...</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {signedDocs.map((doc, idx) => {
                          const isPdf = doc.path.split('?')[0].toLowerCase().endsWith('.pdf')
                          const docUrl = doc.signedUrl

                          return (
                            <div key={idx} className="group relative bg-white  rounded-3xl border border-primary-100  overflow-hidden shadow-sm hover:shadow-md transition-all h-[240px]">
                              <div className="absolute top-4 left-4 z-10 px-3 py-1 bg-primary-900/80 backdrop-blur-md text-white rounded-lg text-[10px] font-black uppercase tracking-widest">
                                {isPdf ? 'PDF' : 'IMAGE'}
                              </div>

                              <div className="w-full h-full flex items-center justify-center p-4">
                                {isPdf || !docUrl ? (
                                  <FileText size={48} className="text-primary-200" />
                                ) : (
                                  <img src={docUrl} alt="Document" className="w-full h-full object-contain" />
                                )}
                              </div>

                              {docUrl && (
                                <div className="absolute inset-0 bg-primary-900/60 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center backdrop-blur-sm">
                                  <a
                                    href={docUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-6 py-3 bg-white text-primary-900 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-xl"
                                  >
                                    View Full Document <ExternalLink size={14} />
                                  </a>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-5 sm:p-8 border-t border-primary-100  bg-primary-50/50  flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4">
              {candidate.status === 'pending_review' ? (
                <>
                  <button
                    onClick={() => onReject('')}
                    disabled={isLoading}
                    className="w-full sm:w-auto px-6 sm:px-10 py-4 sm:py-5 bg-white border border-red-100 text-red-600 rounded-[2.5rem] font-black uppercase tracking-widest text-xs hover:bg-red-50 transition-all flex items-center justify-center gap-2"
                  >
                    {isLoading ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                    Reject Candidate
                  </button>
                  <button
                    onClick={onApprove}
                    disabled={isLoading}
                    className="w-full sm:w-auto px-6 sm:px-12 py-4 sm:py-5 bg-primary-800 text-white rounded-[2.5rem] font-black uppercase tracking-widest text-xs hover:bg-primary-900 transition-all flex items-center justify-center gap-3 shadow-2xl shadow-primary-900/30 active:scale-95"
                  >
                    {isLoading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                    Approve & Create Account
                  </button>
                </>
              ) : candidate.status === 'meets_expectations' ? (
                <div className="flex items-center gap-3 px-8 py-4 bg-emerald-50 text-emerald-700 rounded-[2rem] border border-emerald-100 text-xs font-black uppercase tracking-widest italic shadow-sm">
                  <CheckCircle2 size={18} />
                  Candidate Account Active
                </div>
              ) : candidate.status === 'invited' ? (
                <div className="flex items-center gap-3 px-8 py-4 bg-primary-50 text-primary-800 rounded-[2rem] border border-primary-100 text-xs font-black uppercase tracking-widest italic shadow-sm">
                  <Clock size={18} className="animate-pulse" />
                  Waiting for candidate to complete profile
                </div>
              ) : (
                <div className="flex items-center gap-3 px-8 py-4 bg-red-50 text-red-700 rounded-[2rem] border border-red-100 text-xs font-black uppercase tracking-widest italic shadow-sm">
                  <XCircle size={18} />
                  Candidate Ineligible / Rejected
                </div>
              )}
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
