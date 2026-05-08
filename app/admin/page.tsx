'use client'

import { createClient } from '@/utils/supabase/client'
import {
  Users,
  TrendingUp,
  Clock,
  CheckCircle2,
  FileCheck,
  GraduationCap,
  ArrowRight,
  DollarSign,
  AlertCircle,
  Mail,
  Zap,
  FileText,
  ShieldCheck,
  Info,
  Activity,
  Sparkles,
  Search
} from 'lucide-react'
import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

import OnboardingTour from '@/components/shared/OnboardingTour'
import { fullMasterTour } from '@/constants/platformTours'

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalCandidates: 0,
    activeScholars: 0,
    pendingPerformance: 0,
    totalDisbursed: 0
  })
  const [recentCandidates, setRecentCandidates] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const supabase = createClient()

  const fetchDashboardData = async () => {
    setLoading(true)

    // 1. Total Candidates
    const { count: candidates } = await supabase
      .from('scholarship_candidates')
      .select('*', { count: 'exact', head: true })

    // 2. Active Scholars (Verified Students)
    const { count: scholars } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student')
      .eq('verification_status', 'verified')

    // 3. Pending Performance Reviews
    const { count: pendingPerf } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('performance_status', 'submitted')

    // 4. Total Disbursed (Sum)
    const { data: payments } = await supabase
      .from('stipend_disbursements')
      .select('amount')

    const totalDisbursed = payments?.reduce((acc, curr) => acc + Number(curr.amount), 0) || 0

    setStats({
      totalCandidates: candidates || 0,
      activeScholars: scholars || 0,
      pendingPerformance: pendingPerf || 0,
      totalDisbursed: totalDisbursed
    })

    // 5. Recent Candidates (top 5)
    const { data: recent } = await supabase
      .from('scholarship_candidates')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(5)

    if (recent) setRecentCandidates(recent)
    setLoading(false)
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const adminStatsCards = [
    { label: 'Active Scholars', value: stats.activeScholars.toString(), icon: GraduationCap, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/30' },
    { label: 'Total Disbursed', value: `₦${stats.totalDisbursed.toLocaleString()}`, icon: DollarSign, color: 'text-primary-800', bg: 'bg-primary-100 dark:bg-primary-800/30' },
    { label: 'Pending Reviews', value: stats.pendingPerformance.toString(), icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/30' },
    { label: 'New Candidates', value: stats.totalCandidates.toString(), icon: Users, color: 'text-primary-500', bg: 'bg-primary-50 dark:bg-primary-950/30' },
  ]

  return (
    <div className="space-y-10">
      <OnboardingTour steps={fullMasterTour} tourKey="admin-tour" />

      <div id="tour-admin-welcome" className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-primary-900 dark:text-white mb-2 uppercase tracking-tighter">Admin Overview</h1>
          <p className="text-primary-700/60 dark:text-primary-300/60">Monitor foundation operations and scholar progress.</p>
        </div>
        <div className="flex items-center gap-3 p-2 bg-white dark:bg-primary-900/40 rounded-2xl border border-primary-100 dark:border-primary-800">
          <Activity size={18} className="text-emerald-500 ml-2" />
          <span className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 mr-4">Live System Active</span>
        </div>
      </div>

      {/* Main Stats */}
      <div id="tour-admin-stats" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {adminStatsCards.map((stat, index) => {
          const Icon = stat.icon
          return (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="p-6 rounded-[2.5rem] bg-white dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800 shadow-sm relative overflow-hidden group"
            >
              <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110", stat.bg)}>
                <Icon size={24} className={stat.color} />
              </div>
              <div className="text-2xl font-black text-primary-900 dark:text-white mb-1 tracking-tighter">{stat.value}</div>
              <div className="text-[10px] font-black text-primary-700/40 dark:text-primary-300/40 uppercase tracking-widest">{stat.label}</div>
            </motion.div>
          )
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity */}
        <div id="tour-admin-intake" className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-bold text-primary-900 dark:text-white uppercase tracking-tight italic">New Candidate Intake</h3>
            <Link href="/admin/candidates" className="text-[10px] font-black text-primary-800 uppercase tracking-widest hover:underline flex items-center gap-1">
              View Database <ArrowRight size={12} />
            </Link>
          </div>

          <div className="bg-white dark:bg-primary-900/20 rounded-[3rem] border border-primary-100 dark:border-primary-800 overflow-hidden shadow-sm min-h-[350px]">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-primary-100 dark:border-primary-800">
                  <th className="px-8 py-6 text-[10px] font-black text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest">Candidate</th>
                  <th className="px-8 py-6 text-[10px] font-black text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest">Institution</th>
                  <th className="px-8 py-6 text-[10px] font-black text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest">Status</th>
                  <th className="px-8 py-6"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-50 dark:divide-primary-900 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-20 text-center text-primary-500 font-bold uppercase tracking-widest animate-pulse italic">Fetching real-time updates...</td>
                  </tr>
                ) : recentCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-20 text-center text-primary-500/40 font-black uppercase tracking-widest">No Recent Candidates</td>
                  </tr>
                ) : recentCandidates.map((row) => (
                  <tr key={row.id} className="hover:bg-primary-50/50 dark:hover:bg-primary-900/10 transition-colors group">
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-800 flex items-center justify-center text-sm font-black text-primary-800 uppercase italic">
                          {row.full_name ? row.full_name.charAt(0) : '?'}
                        </div>
                        <span className="font-bold text-primary-900 dark:text-white uppercase tracking-tighter">{row.full_name || 'Invited Candidate'}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5 text-primary-700/70 dark:text-primary-300/70 font-medium italic">
                      {row.school_name || 'N/A'}
                    </td>
                    <td className="px-8 py-5">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                        row.status === 'meets_expectations' ? 'bg-emerald-50 text-emerald-600' : 'bg-primary-50 text-primary-600'
                      )}>
                        {row.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-8 py-5 text-right">
                      <Link href={`/admin/candidates`} className="p-3 bg-white dark:bg-primary-800 rounded-xl shadow-sm border border-primary-100 dark:border-primary-800 group-hover:bg-primary-800 group-hover:text-white transition-all inline-block">
                        <ArrowRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sidebar Mini Section */}
        <div id="tour-admin-quick" className="space-y-8">
          <h3 className="text-xl font-bold text-primary-900 dark:text-white uppercase tracking-tight italic">Quick Control</h3>
          <div className="grid grid-cols-1 gap-4">
            <Link href="/admin/broadcast" className="p-6 rounded-[2rem] bg-primary-800 text-white font-black uppercase tracking-widest text-[10px] hover:bg-primary-900 hover:shadow-xl transition-all flex items-center justify-between group">
              <span>Send Broadcast</span>
              <Mail className="group-hover:translate-x-1 transition-transform" size={18} />
            </Link>
            <Link href="/admin/students" className="p-6 rounded-[2rem] bg-white dark:bg-primary-900/20 border border-primary-100 dark:border-primary-800 text-primary-900 dark:text-white font-black uppercase tracking-widest text-[10px] hover:bg-primary-50 transition-all flex items-center justify-between group">
              <span>Review Performance</span>
              <div className="relative">
                <FileCheck size={18} className="text-primary-400" />
                {stats.pendingPerformance > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />}
              </div>
            </Link>
            <div className="p-8 rounded-[2.5rem] bg-emerald-50 border border-emerald-100 space-y-4">
              <DollarSign size={32} className="text-emerald-600" />
              <div>
                <p className="text-[10px] font-black text-emerald-800/50 uppercase tracking-widest">Active Disbursement</p>
                <p className="text-2xl font-black text-emerald-900 italic">₦{stats.totalDisbursed.toLocaleString()}</p>
              </div>
              <Link href="/admin/students" className="text-[10px] font-black text-emerald-700 uppercase tracking-widest hover:underline block">Manage Payments →</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
