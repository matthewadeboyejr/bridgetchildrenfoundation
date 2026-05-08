'use client'

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  AlertCircle,
  ChevronRight,
  ArrowRight,
  User,
  ShieldAlert,
  Sparkles,
  Activity,
  Search,
  Users,
  Mail,
  GraduationCap,
  TrendingUp,
  ShieldCheck,
  Info,

  Zap
} from 'lucide-react'
import { getPendingRequests, processChangeRequest } from '@/app/actions/requests'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import OnboardingTour from '@/components/shared/OnboardingTour'
import { fullMasterTour } from '@/constants/platformTours'

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<any>(null)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    fetchRequests()
  }, [])

  const fetchRequests = async () => {
    setLoading(true)
    const data = await getPendingRequests()
    setRequests(data)
    setLoading(false)
  }

  const handleAction = async (status: 'approved' | 'rejected') => {
    if (!selectedRequest) return
    setProcessingId(selectedRequest.id)
    try {
      const result = await processChangeRequest(
        selectedRequest.id,
        selectedRequest.user_id,
        status,
        status === 'approved' ? selectedRequest.requested_changes : null,
        feedback
      )
      if (result.success) {
        toast.success(`Request ${status} successfully`)
        setSelectedRequest(null)
        setFeedback('')
        fetchRequests()
      }
    } catch (err: any) {
      toast.error(err.message || 'Operation failed')
    } finally {
      setProcessingId(null)
    }
  }

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20">
      <OnboardingTour steps={fullMasterTour} tourKey="admin-tour" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-primary-900 dark:text-white mb-2 uppercase tracking-tighter italic">Change Requests</h1>
          <p className="text-primary-700/60 dark:text-primary-300/60 font-medium text-sm flex items-center gap-2">
            <Clock size={16} className="text-primary-400" />
            Review and approve student biodata update requests.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* List side */}
        <div id="tour-requests-list" className="lg:col-span-5 space-y-4">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4 bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800">
              <Loader2 size={40} className="text-primary-500 animate-spin" />
              <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest italic">Syncing Requests...</p>
            </div>
          ) : requests.length === 0 ? (
            <div className="p-20 flex flex-col items-center justify-center gap-6 bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 text-center">
              <div className="w-16 h-16 bg-primary-50 dark:bg-primary-800 rounded-2xl flex items-center justify-center text-primary-300">
                <CheckCircle2 size={32} />
              </div>
              <div>
                <p className="text-lg font-black text-primary-900 dark:text-white uppercase tracking-tight">Inbox Clean</p>
                <p className="text-xs font-medium text-primary-700/60 dark:text-primary-300/60 mt-1 italic">No pending change requests at the moment.</p>
              </div>
            </div>
          ) : (
            requests.map((req) => (
              <motion.button
                key={req.id}
                layoutId={req.id}
                onClick={() => setSelectedRequest(req)}
                className={cn(
                  "w-full p-6 bg-white dark:bg-primary-900/20 border text-left rounded-[2rem] transition-all hover:shadow-md group flex items-center justify-between",
                  selectedRequest?.id === req.id
                    ? "border-primary-800 ring-2 ring-primary-800/10 shadow-lg"
                    : "border-primary-100 dark:border-primary-800"
                )}
              >
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg transition-colors shadow-sm",
                    selectedRequest?.id === req.id ? "bg-primary-800 text-white" : "bg-primary-50 dark:bg-primary-800 text-primary-800 dark:text-primary-400"
                  )}>
                    {req.profiles?.full_name?.charAt(0) || 'S'}
                  </div>
                  <div>
                    <p className="font-bold text-primary-900 dark:text-white uppercase tracking-tight text-sm">
                      {req.profiles?.full_name}
                    </p>
                    <p className="text-[10px] text-primary-700/50 dark:text-primary-300/50 font-bold uppercase tracking-widest mt-0.5 italic">
                      {new Date(req.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <ChevronRight size={20} className={cn(
                  "text-primary-200 group-hover:text-primary-800 group-hover:translate-x-1 transition-all",
                  selectedRequest?.id === req.id && "text-primary-800 translate-x-1"
                )} />
              </motion.button>
            ))
          )}
        </div>

        {/* Detail side */}
        <div className="lg:col-span-7">
          <AnimatePresence mode="wait">
            {selectedRequest ? (
              <motion.div
                key="detail"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 p-8 md:p-12 shadow-sm space-y-10 sticky top-10"
              >
                <div className="flex items-center justify-between border-b border-primary-50 dark:border-primary-800 pb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-primary-800 text-white flex items-center justify-center shadow-lg shadow-primary-900/20">
                      <User size={28} />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black text-primary-900 dark:text-white uppercase tracking-tight italic leading-tight">
                        {selectedRequest.profiles?.full_name}
                      </h3>
                      <p className="text-[10px] font-bold text-primary-500 uppercase tracking-[0.2em] mt-1 italic">
                        {selectedRequest.profiles?.email}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 py-2 bg-amber-50 text-amber-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-amber-100">
                    Pending Review
                  </div>
                </div>

                <div className="space-y-8">
                  <section className="space-y-4">
                    <h4 className="text-[10px] font-black text-primary-400 uppercase tracking-[0.3em] flex items-center gap-2">
                      <ShieldAlert size={14} className="text-primary-300" />
                      Requested Changes
                    </h4>
                    <div className="grid grid-cols-1 gap-4">
                      {Object.entries(selectedRequest.requested_changes).map(([field, value]: [string, any]) => (
                        <div key={field} className="bg-primary-50/50 dark:bg-primary-800/30 p-6 rounded-3xl border border-primary-100 dark:border-primary-800 flex items-center justify-between group">
                          <div>
                            <p className="text-[10px] font-black text-primary-400 uppercase tracking-widest mb-2">{field.replace('_', ' ')}</p>
                            <p className="text-sm font-bold text-primary-900 dark:text-white uppercase tracking-tight italic">{value}</p>
                          </div>
                          <div className="w-10 h-10 rounded-full bg-white dark:bg-primary-900 flex items-center justify-center text-primary-200 group-hover:text-primary-800 transition-colors shadow-sm">
                            <ArrowRight size={18} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h4 className="text-[10px] font-black text-primary-400 uppercase tracking-[0.3em] flex items-center gap-2">
                      <AlertCircle size={14} className="text-primary-300" />
                      Reason Provided
                    </h4>
                    <div className="p-6 bg-white dark:bg-primary-950 rounded-3xl border border-primary-100 dark:border-primary-800 italic text-sm text-primary-800 dark:text-primary-200 leading-relaxed font-medium">
                      "{selectedRequest.reason}"
                    </div>
                  </section>

                  {selectedRequest.proof_url && (
                    <section className="space-y-4">
                      <h4 className="text-[10px] font-black text-primary-400 uppercase tracking-[0.3em] flex items-center gap-2">
                        <FileText size={14} className="text-primary-300" />
                        Supporting Evidence
                      </h4>
                      <a
                        href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/request_proofs/${selectedRequest.proof_url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-4 p-6 bg-emerald-50 hover:bg-emerald-100 border border-emerald-100 rounded-3xl transition-all group"
                      >
                        <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm group-hover:scale-110 transition-transform">
                          <FileText size={24} />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest">View Proof Document</p>
                          <p className="text-[9px] font-bold text-emerald-600/70 uppercase tracking-tight">Click to open in new tab</p>
                        </div>
                        <ArrowRight size={20} className="ml-auto text-emerald-300 group-hover:translate-x-1 transition-transform" />
                      </a>
                    </section>
                  )}

                  <section className="space-y-4 pt-4">
                    <h4 className="text-[10px] font-black text-primary-400 uppercase tracking-[0.3em]">Administrator Actions</h4>
                    <textarea
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Add feedback or reason for rejection (optional)..."
                      className="w-full px-6 py-5 bg-primary-50/50 dark:bg-primary-800/30 border border-primary-100 dark:border-primary-800 rounded-[2rem] focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all min-h-[120px] resize-none font-medium italic"
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <button
                        onClick={() => handleAction('rejected')}
                        disabled={processingId !== null}
                        className="py-5 bg-white border border-red-100 text-red-600 rounded-[2rem] font-black uppercase tracking-widest text-[10px] hover:bg-red-50 transition-all flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50"
                      >
                        {processingId === selectedRequest.id ? <Loader2 size={16} className="animate-spin" /> : <XCircle size={16} />}
                        Reject Request
                      </button>
                      <button
                        onClick={() => handleAction('approved')}
                        disabled={processingId !== null}
                        className="py-5 bg-primary-800 text-white rounded-[2rem] font-black uppercase tracking-widest text-[10px] hover:bg-primary-900 transition-all flex items-center justify-center gap-3 shadow-xl shadow-primary-900/20 active:scale-95 disabled:opacity-50"
                      >
                        {processingId === selectedRequest.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                        Approve Changes
                      </button>
                    </div>
                  </section>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center p-20 text-center bg-primary-50/30 dark:bg-primary-900/10 rounded-[3rem] border-2 border-dashed border-primary-100 dark:border-primary-800"
              >
                <div className="w-20 h-20 bg-white dark:bg-primary-800 rounded-3xl flex items-center justify-center text-primary-100 mb-6 shadow-sm">
                  <ArrowRight size={40} className="-rotate-45" />
                </div>
                <h3 className="text-xl font-black text-primary-900 dark:text-white uppercase tracking-tight italic">No Request Selected</h3>
                <p className="text-xs font-medium text-primary-700/60 dark:text-primary-300/60 mt-2 max-w-[280px] italic">
                  Select a student from the list on the left to review their requested data changes.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
