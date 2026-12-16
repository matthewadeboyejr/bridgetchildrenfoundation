'use client'

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  ExternalLink,
  GraduationCap,
  TrendingUp,
  ShieldCheck,
  XCircle
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'

interface CourseItem {
  code: string
  title: string
  grade: string
}

interface PerformanceRecordItem {
  id: string
  level: string
  term: string | null
  session: string | null
  gpa: number | null
  courses?: CourseItem[] | null
  documents_url?: string[] | null
  status?: string | null
}

interface PerformanceStudent {
  id: string
  full_name: string | null
}

interface PerformanceReviewModalProps {
  isOpen: boolean
  onClose: () => void
  onApprove: () => void
  onReject: (feedback: string) => void
  student: PerformanceStudent | null
  isLoading: boolean
}

export default function PerformanceReviewModal({
  isOpen,
  onClose,
  onApprove,
  onReject,
  student,
  isLoading
}: PerformanceReviewModalProps) {
  const [record, setRecord] = useState<PerformanceRecordItem | null>(null)
  const [fetching, setFetching] = useState(false)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    let active = true
    async function fetchLatestRecord() {
      if (!isOpen || !student?.id) {
        setRecord(null)
        setFeedback('')
        return
      }
      setFetching(true)
      const supabase = createClient()
      const { data } = await supabase
        .from('performance_records')
        .select('*')
        .eq('student_id', student.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (active) {
        setRecord((data as PerformanceRecordItem) || null)
        setFetching(false)
      }
    }
    fetchLatestRecord()
    return () => { active = false }
  }, [isOpen, student?.id])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-primary-950/40 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white rounded-[2rem] sm:rounded-[3rem] w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col border border-primary-100"
      >
        <div className="p-6 sm:p-8 border-b border-primary-100 flex items-center justify-between bg-primary-50/50">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary-800 flex items-center justify-center text-white shadow-lg">
              <GraduationCap size={24} />
            </div>
            <div>
              <h2 className="text-xl font-black text-primary-900 uppercase tracking-tight">Academic Review</h2>
              <p className="text-xs font-bold text-primary-700/50 uppercase tracking-widest">{student?.full_name}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-3 hover:bg-primary-100 rounded-2xl transition-colors">
            <X size={20} className="text-primary-400" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {fetching ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Loader2 size={40} className="text-primary-500 animate-spin" />
              <p className="text-xs font-bold text-primary-700/40 uppercase tracking-widest">Accessing academic archives...</p>
            </div>
          ) : !record ? (
            <div className="text-center py-20 bg-primary-50 rounded-[2rem] border border-primary-100">
              <AlertCircle size={48} className="mx-auto text-primary-200 mb-4" />
              <p className="font-bold text-primary-900 mb-2">No records found</p>
              <p className="text-sm text-primary-700/50 font-medium">The student has not submitted any performance records yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-6 rounded-3xl bg-primary-50 border border-primary-100">
                    <p className="text-[10px] font-black text-primary-700/50 uppercase tracking-widest mb-1">Level / Session</p>
                    <p className="text-xl font-black text-primary-900">
                      {record.level} <span className="text-xs opacity-50 block">{record.session || 'N/A'}</span>
                    </p>
                  </div>
                  <div className="p-6 rounded-3xl bg-primary-50 border border-primary-100">
                    <p className="text-[10px] font-black text-primary-700/50 uppercase tracking-widest mb-1">Term / Semester</p>
                    <p className="text-xl font-black text-primary-900">{record.term || 'N/A'}</p>
                  </div>
                </div>

                <div className="p-6 rounded-3xl bg-emerald-50 border border-emerald-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest mb-1">Reported Result</p>
                      <p className="text-3xl font-black text-emerald-900">{record.gpa ?? 'N/A'}</p>
                    </div>
                    <TrendingUp size={32} className="text-emerald-200" />
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-xs font-black text-primary-900 uppercase tracking-widest border-b border-primary-100 pb-2 flex items-center gap-2">
                    <CheckCircle2 size={14} className={record.courses?.length ? 'text-emerald-500' : 'text-primary-300'} />
                    Courses Logged
                  </h4>
                  <div className="space-y-2 max-h-[240px] overflow-y-auto pr-2">
                    {record.courses && record.courses.length > 0 ? (
                      record.courses.map((course, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-white rounded-xl border border-primary-50">
                          <div>
                            <p className="text-[10px] font-black text-primary-800 uppercase leading-none mb-1">{course.code}</p>
                            <p className="text-xs font-bold text-primary-900">{course.title}</p>
                          </div>
                          <div className="w-8 h-8 rounded-lg bg-primary-50 flex items-center justify-center text-xs font-black text-primary-800">
                            {course.grade}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-4 rounded-xl border border-dashed border-primary-200 text-center">
                        <p className="text-[10px] font-bold text-primary-400 uppercase tracking-widest">No detailed courses logged</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-primary-700/50 tracking-widest px-1">
                    Rejection Feedback (Optional)
                  </label>
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Reason for rejection or instructions for re-upload..."
                    className="w-full p-4 bg-primary-50/50 border border-primary-100 rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 text-xs min-h-[84px] resize-none"
                  />
                </div>
              </div>

              <div className="space-y-4 flex flex-col">
                <h4 className="text-xs font-black text-primary-900 uppercase tracking-widest border-b border-primary-100 pb-2 flex items-center gap-2">
                  <FileText size={14} className="text-primary-500" />
                  Supporting Documents{' '}
                  {record.documents_url && record.documents_url.length > 0 && (
                    <span className="text-primary-400 font-bold">({record.documents_url.length})</span>
                  )}
                </h4>
                {record.documents_url && record.documents_url.length > 0 ? (
                  <div className="space-y-4 flex-1">
                    {record.documents_url.map((url, idx) => (
                      <div key={idx} className="min-h-[200px] bg-primary-50 rounded-[2rem] border border-primary-100 relative group overflow-hidden">
                        <div className="absolute top-3 left-3 z-10 px-2 py-1 bg-primary-900/70 text-white rounded-lg text-[9px] font-black uppercase tracking-widest">
                          Doc {idx + 1}
                        </div>
                        {url.split('?')[0].toLowerCase().endsWith('.pdf') ? (
                          <iframe src={url} title={`Document ${idx + 1}`} className="w-full h-48 rounded-[2rem]" />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={url} alt={`Document ${idx + 1}`} className="w-full h-48 object-contain p-4" />
                        )}
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="absolute bottom-3 right-3 p-2 bg-primary-800 text-white rounded-xl shadow-xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 text-[10px] font-black"
                        >
                          Open <ExternalLink size={12} />
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center bg-red-50 rounded-[2rem] border border-red-100 p-8 text-center">
                    <XCircle size={40} className="text-red-300 mb-4" />
                    <p className="text-sm font-bold text-red-900 mb-1 uppercase tracking-tight">No proof provided</p>
                    <p className="text-xs text-red-800/60 font-medium italic">Student submitted results without uploading a document.</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="p-5 sm:p-8 border-t border-primary-100 bg-primary-50/50 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onReject(feedback)}
            disabled={isLoading || fetching}
            className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-3 bg-white border border-red-100 text-red-600 rounded-2xl font-black uppercase tracking-widest text-[10px] hover:bg-red-50 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
            Reject &amp; Re-request
          </button>
          <button
            type="button"
            onClick={onApprove}
            disabled={isLoading || fetching || !record}
            className="w-full sm:w-auto px-6 sm:px-10 py-3.5 sm:py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {isLoading ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
            Approve Performance
          </button>
        </div>
      </motion.div>
    </div>
  )
}
