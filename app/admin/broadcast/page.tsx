'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Send,
  Users,
  Mail,
  MessageSquare,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Filter,
  Eye
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { sendBroadcastEmail } from '@/app/actions/email'
import { cn } from '@/lib/utils'

import OnboardingTour from '@/components/shared/OnboardingTour'
import { fullMasterTour } from '@/constants/platformTours'

export default function BroadcastPage() {
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [students, setStudents] = useState<any[]>([])
  const [selectedFilter, setSelectedFilter] = useState('All')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState({ type: '', text: '' })

  const supabase = createClient()

  useEffect(() => {
    fetchStudents()
  }, [])

  const fetchStudents = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('email, full_name, school_type')
      .eq('role', 'student')

    if (data) setStudents(data)
  }

  const filteredRecipients = students.filter(s => {
    if (selectedFilter === 'All') return true
    return s.school_type === selectedFilter
  })

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (filteredRecipients.length === 0) {
      setStatus({ type: 'error', text: 'No recipients selected' })
      return
    }

    setSending(true)
    setStatus({ type: '', text: '' })

    const recipients = filteredRecipients.map(s => ({
      email: s.email,
      name: s.full_name
    }))

    const result = await sendBroadcastEmail(recipients, subject, message)

    if (result.success) {
      setStatus({ type: 'success', text: `Broadcast successfully sent to ${recipients.length} scholars!` })
      setSubject('')
      setMessage('')
    } else {
      setStatus({ type: 'error', text: 'Failed to send broadcast. Please try again.' })
    }
    setSending(false)
  }

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <OnboardingTour steps={fullMasterTour} tourKey="admin-tour" />

      <div className="mb-10">
        <h1 className="text-3xl font-bold text-primary-900 dark:text-white mb-2 uppercase tracking-tighter">Broadcast Center</h1>
        <p className="text-primary-700/60 dark:text-primary-300/60">Send official announcements to your scholars via email.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Composer */}
        <div className="lg:col-span-2 space-y-8">
          <motion.div
            id="tour-broadcast-form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-primary-900/20 rounded-[3rem] border border-primary-100 dark:border-primary-800 p-8 md:p-12 shadow-xl"
          >
            <form onSubmit={handleSend} className="space-y-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-2 italic">Recipient Filter</label>
                <div className="flex flex-wrap gap-2">
                  {['All', 'University', 'Secondary'].map(f => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSelectedFilter(f)}
                      className={cn(
                        "px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border",
                        selectedFilter === f
                          ? "bg-primary-800 text-white border-primary-900 shadow-md"
                          : "bg-primary-50 text-primary-700 border-primary-100 hover:bg-primary-100"
                      )}
                    >
                      {f} Scholars
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-2 italic">Subject Line</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                  <input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Enter email subject..."
                    className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm font-bold transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-2 italic">Message Content</label>
                <div className="relative">
                  <MessageSquare className="absolute left-4 top-6 text-primary-300" size={18} />
                  <textarea
                    required
                    rows={8}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your announcement here..."
                    className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-[2rem] py-5 pl-12 pr-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm font-medium leading-relaxed transition-all resize-none"
                  />
                </div>
              </div>

              {status.text && (
                <div className={cn(
                  "flex items-center gap-3 p-4 rounded-xl text-xs font-bold",
                  status.type === 'success' ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-red-50 text-red-600 border border-red-100"
                )}>
                  {status.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  {status.text}
                </div>
              )}

              <button
                type="submit"
                disabled={sending}
                className="w-full py-5 bg-primary-800 hover:bg-primary-900 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3"
              >
                {sending ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Dispatching Emails...
                  </>
                ) : (
                  <>
                    <Send size={18} />
                    Send Broadcast to {filteredRecipients.length} Scholars
                  </>
                )}
              </button>
            </form>
          </motion.div>
        </div>

        {/* Info / Sidebar */}
        <div className="space-y-8">
          <div className="bg-primary-50 dark:bg-primary-900/40 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 p-8 space-y-6">
            <h3 className="text-xs font-black text-primary-900 dark:text-white uppercase tracking-widest border-b border-primary-100 dark:border-primary-800 pb-2">Target Audience</h3>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users size={18} className="text-primary-500" />
                <span className="text-sm font-bold text-primary-800 dark:text-primary-300">Total Scholars</span>
              </div>
              <span className="text-lg font-black text-primary-900 dark:text-white">{filteredRecipients.length}</span>
            </div>
            <div className="p-4 bg-white dark:bg-primary-800/50 rounded-2xl space-y-2 border border-primary-50">
              <p className="text-[10px] font-bold text-primary-700/40 uppercase tracking-tight italic flex items-center gap-2">
                <Eye size={12} /> Recipients Preview:
              </p>
              <div className="max-h-[200px] overflow-y-auto space-y-1">
                {filteredRecipients.slice(0, 10).map((s, i) => (
                  <p key={i} className="text-xs font-medium text-primary-900 dark:text-white truncate">{s.full_name}</p>
                ))}
                {filteredRecipients.length > 10 && <p className="text-xs text-primary-400">...and {filteredRecipients.length - 10} more</p>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
