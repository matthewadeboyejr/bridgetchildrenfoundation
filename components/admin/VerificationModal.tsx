'use client'

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  FileText,
  Loader2,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  XCircle
} from 'lucide-react'
import { getStudentVerificationDocuments, type SignedCandidateDocument } from '@/app/actions/admin'

interface VerificationStudent {
  id: string
  full_name: string | null
  admission_year: number | null
}

interface VerificationModalProps {
  isOpen: boolean
  onClose: () => void
  onApprove: () => void
  onReject: (feedback: string) => void
  student: VerificationStudent | null
  isLoading: boolean
}

export default function VerificationModal({
  isOpen,
  onClose,
  onApprove,
  onReject,
  student,
  isLoading
}: VerificationModalProps) {
  const [feedback, setFeedback] = useState('')
  const [docs, setDocs] = useState<SignedCandidateDocument[]>([])
  const [loadingDocs, setLoadingDocs] = useState(false)

  useEffect(() => {
    let active = true
    async function loadDocs() {
      if (!isOpen || !student?.id) {
        setDocs([])
        setFeedback('')
        return
      }
      setLoadingDocs(true)
      try {
        const signed = await getStudentVerificationDocuments(student.id)
        if (active) setDocs(signed)
      } catch (err) {
        console.error('Failed to load verification documents:', err)
        if (active) setDocs([])
      } finally {
        if (active) setLoadingDocs(false)
      }
    }
    loadDocs()
    return () => { active = false }
  }, [isOpen, student?.id])

  if (!student) return null

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={isLoading ? undefined : onClose}
            className="absolute inset-0 bg-primary-950/40 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border border-white/20"
          >
            <div className="p-6 sm:p-8 md:p-10">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <ShieldCheck size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-primary-900 uppercase tracking-tighter">Verify Scholar</h3>
                    <p className="text-xs font-bold text-primary-700/50 uppercase tracking-widest">Document Authentication</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isLoading}
                  className="p-2 hover:bg-primary-50 rounded-xl transition-colors"
                >
                  <X size={20} className="text-primary-400" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="p-6 bg-primary-50 rounded-3xl border border-primary-100 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-primary-700/50 tracking-widest">Scholar Name</span>
                    <span className="text-sm font-bold text-primary-900">{student.full_name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-primary-700/50 tracking-widest">Target Year</span>
                    <span className="text-sm font-bold text-primary-900">Class of {student.admission_year || 'N/A'}</span>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-primary-100">
                    <p className="text-[10px] font-black uppercase text-primary-700/50 tracking-widest">Submitted Documents</p>
                    {loadingDocs ? (
                      <div className="flex items-center justify-center py-4 gap-2 text-primary-500 text-xs font-bold">
                        <Loader2 size={16} className="animate-spin" />
                        Loading documents...
                      </div>
                    ) : docs.length === 0 ? (
                      <p className="text-xs font-medium text-primary-700/50 italic py-2">
                        No onboarding documents found for this scholar.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {docs.map((doc, idx) => (
                          <a
                            key={doc.path}
                            href={doc.signedUrl || '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-3 w-full px-4 py-3 bg-white border border-primary-100 rounded-2xl text-primary-800 font-bold text-xs hover:bg-primary-800 hover:text-white transition-all shadow-sm group"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <FileText size={16} className="text-primary-400 group-hover:text-white shrink-0" />
                              Document {idx + 1}
                            </span>
                            <ExternalLink size={14} className="opacity-60 shrink-0" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase text-primary-700/50 tracking-widest px-2">Rejection Feedback (Optional)</label>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="e.g., Please upload a clearer image of your letter..."
                    className="w-full p-5 bg-white border border-primary-100 rounded-3xl outline-none focus:ring-2 focus:ring-primary-800 text-sm min-h-[110px] transition-all resize-none"
                  />
                </div>
              </div>

              <div className="flex gap-4 mt-8">
                <button
                  type="button"
                  onClick={() => onReject(feedback)}
                  disabled={isLoading}
                  className="flex-1 py-4 bg-red-50 text-red-600 rounded-2xl font-bold text-sm hover:bg-red-600 hover:text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <XCircle size={18} />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={onApprove}
                  disabled={isLoading}
                  className="flex-1 py-4 bg-primary-800 text-white rounded-2xl font-bold text-sm hover:bg-primary-900 transition-all disabled:opacity-50 shadow-xl shadow-primary-900/10 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 size={18} />
                      Verify Document
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
