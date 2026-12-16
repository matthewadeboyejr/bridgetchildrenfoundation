'use client'

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  FileText,
  GraduationCap,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  DollarSign,
  TrendingUp,
  CreditCard,
  Zap,
  Info,
  Sparkles
} from 'lucide-react'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'
import { formatDistanceToNow } from 'date-fns'
import { cn } from '@/lib/utils'

import OnboardingTour from '@/components/shared/OnboardingTour'
import { studentMasterTour } from '@/constants/platformTours'

export default function StudentDashboard() {
  const [profile, setProfile] = useState<any>(null)
  const [lastPayment, setLastPayment] = useState<any>(null)
  const [latestRecord, setLatestRecord] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // 1. Fetch Profile & Biodata
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      const { data: biodataData } = await supabase
        .from('student_biodata')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      setProfile({ ...profileData, ...biodataData })

      // 2. Fetch Last Payment
      const { data: payments } = await supabase
        .from('stipend_disbursements')
        .select('*')
        .eq('student_id', user.id)
        .order('payment_date', { ascending: false })
        .limit(1)
      if (payments?.[0]) setLastPayment(payments[0])

      // 3. Fetch Latest Verified Academic Record (fallback to latest submitted)
      const { data: verifiedRecords } = await supabase
        .from('performance_records')
        .select('*')
        .eq('student_id', user.id)
        .eq('status', 'verified')
        .order('created_at', { ascending: false })
        .limit(1)

      if (verifiedRecords?.[0]) {
        setLatestRecord(verifiedRecords[0])
      } else {
        const { data: records } = await supabase
          .from('performance_records')
          .select('*')
          .eq('student_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
        if (records?.[0]) setLatestRecord(records[0])
      }

      setLoading(false)
    }
    fetchData()
  }, [])

  if (loading) return (
    <div className="p-20 flex flex-col items-center justify-center gap-4">
      <Zap size={40} className="text-primary-800 animate-pulse" />
      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest italic">Synchronizing Dashboard...</p>
    </div>
  )

  const hasMissingBank = !profile?.bank_details?.accountNumber
  const latestScore = latestRecord?.cgpa ?? latestRecord?.gpa
  const isPercentage = profile?.school_type === 'Secondary' || (latestScore !== undefined && Number(latestScore) > 5)

  return (
    <div className="space-y-10 pb-20">
      <OnboardingTour steps={studentMasterTour} tourKey="student-tour" />

      {/* Critical Alerts */}
      {(hasMissingBank || profile?.is_performance_requested) && (
        <div className="space-y-4">
          {hasMissingBank && (
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="p-5 sm:p-6 rounded-3xl bg-amber-50 border border-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 shadow-sm">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 shrink-0">
                  <CreditCard size={24} />
                </div>
                <div>
                  <p className="text-sm font-black text-amber-900 uppercase tracking-tight">Bank Details Missing</p>
                  <p className="text-xs text-amber-800/60 font-medium italic">Please update your banking info to ensure you receive your stipends.</p>
                </div>
              </div>
              <Link href="/dashboard/financials" className="w-full sm:w-auto text-center px-6 py-2.5 bg-amber-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-amber-700 transition-all shrink-0">Update Now</Link>
            </motion.div>
          )}
          {profile?.is_performance_requested && (
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="p-5 sm:p-6 rounded-3xl bg-primary-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 shadow-xl">
              <div className="flex items-start sm:items-center gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center shrink-0">
                  <GraduationCap size={24} />
                </div>
                <div>
                  <p className="text-sm font-black uppercase tracking-tight">Performance Review Requested</p>
                  <p className="text-xs text-white/60 font-medium italic">An administrator has requested your latest results.</p>
                </div>
              </div>
              <Link href="/dashboard/performance" className="w-full sm:w-auto text-center px-6 py-2.5 bg-white text-primary-800 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-primary-50 transition-all shrink-0">Upload Results</Link>
            </motion.div>
          )}
        </div>
      )}

      {/* Header */}
      <div id="tour-welcome" className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-primary-900  mb-2 uppercase tracking-tighter italic">
            Hi, {profile?.full_name?.split(' ')[0] || 'Scholar'}
          </h1>
          <p className="text-primary-700/60  font-medium italic">
            {profile?.school_name ? `${profile.school_name} • ${profile.current_class || 'Scholar'}` : 'Your scholarship journey at a glance.'}
          </p>
        </div>
        {profile?.verification_status === 'verified' && (
          <div className="flex items-center gap-3 px-6 py-3 bg-white  rounded-2xl border border-primary-100  shadow-sm">
            <ShieldCheck size={20} className="text-emerald-500" />
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Verified Scholar</span>
          </div>
        )}
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Financial Status */}
        <div id="tour-financials" className="md:col-span-2 bg-white  rounded-[2rem] sm:rounded-[3rem] border border-primary-100  p-6 sm:p-10 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-50  rounded-full blur-3xl -mr-16 -mt-16" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 md:gap-10">
            <div className="space-y-6">
              <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight flex items-center gap-3">
                <DollarSign size={24} className="text-emerald-600" />
                Financial Standing
              </h3>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-sm font-black text-primary-700/50 uppercase">Assigned Stipend:</span>
                <span className="text-2xl sm:text-3xl font-black text-primary-900  italic">₦{profile?.stipend_amount?.toLocaleString() || '0'}</span>
              </div>
              <div className="flex flex-wrap items-center gap-6 pt-4 border-t border-primary-50 ">
                <div>
                  <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest mb-1 italic">Last Received</p>
                  <p className="text-lg font-bold text-emerald-600">{lastPayment ? `₦${lastPayment.amount.toLocaleString()}` : 'No payments yet'}</p>
                </div>
                {lastPayment && (
                  <div>
                    <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest mb-1 italic">Date</p>
                    <p className="text-sm font-bold text-primary-900 ">{new Date(lastPayment.payment_date).toLocaleDateString()}</p>
                  </div>
                )}
              </div>
            </div>
            <Link href="/dashboard/financials" className="self-start md:self-center p-4 bg-primary-800 text-white rounded-[2rem] shadow-xl hover:scale-105 transition-all group-hover:bg-primary-900 inline-flex items-center gap-2">
              <span className="md:hidden text-[10px] font-black uppercase tracking-widest">Manage Financials</span>
              <ArrowRight size={24} />
            </Link>
          </div>
        </div>

        {/* Academic Standings */}
        <div id="tour-academic" className="bg-primary-50  rounded-[3rem] border border-primary-100  p-10 space-y-8">
          <h3 className="text-lg font-black text-primary-900  uppercase tracking-tight flex items-center gap-3">
            <TrendingUp size={24} className="text-primary-800" />
            Academic standing
          </h3>
          <div className="text-center py-6 bg-white  rounded-[2rem] border border-primary-100 ">
            <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest mb-2 italic">
              {latestRecord?.status === 'verified' ? 'Verified Result' : 'Latest Reported Result'}
            </p>
            <p className="text-5xl font-black text-primary-900  tracking-tighter italic">
              {latestScore ?? '0.00'}
              <span className="text-sm text-primary-400">
                {isPercentage ? '%' : `/${latestRecord?.scale || '5.0'}`}
              </span>
            </p>
          </div>
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-primary-700/50 uppercase tracking-widest italic">Latest Submission:</span>
              <span className="text-primary-900 ">{latestRecord ? `Level ${latestRecord.level}` : 'N/A'}</span>
            </div>
            <Link href="/dashboard/performance" className="block text-center py-3 bg-primary-100  text-primary-800  rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-primary-800 hover:text-white transition-all">Detailed History</Link>
          </div>
        </div>
      </div>

      {/* Timeline / Recent Activity */}
      <div id="tour-activity" className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          <h3 className="text-xl font-bold text-primary-900  uppercase tracking-tight italic">Activity Timeline</h3>
          <div className="space-y-4">
            {lastPayment && (
              <div className="p-6 bg-white  rounded-3xl border border-primary-50  flex items-center gap-6">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <p className="text-sm font-bold text-primary-900  uppercase tracking-tight italic">Stipend Disbursement Received</p>
                  <p className="text-xs text-primary-700/50 uppercase tracking-widest font-bold">
                    {formatDistanceToNow(new Date(lastPayment.payment_date), { addSuffix: true })}
                  </p>
                </div>
              </div>
            )}
            <div className="p-6 bg-white  rounded-3xl border border-primary-50  flex items-center gap-6">
              <div className="w-12 h-12 bg-primary-100 text-primary-800 rounded-2xl flex items-center justify-center">
                <Info size={24} />
              </div>
              <div>
                <p className="text-sm font-bold text-primary-900  uppercase tracking-tight italic">Welcome to the Bridget Dashboard</p>
                <p className="text-xs text-primary-700/50 uppercase tracking-widest font-bold italic">Account Active</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
