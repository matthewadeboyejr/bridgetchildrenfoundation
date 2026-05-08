'use client'

import React, { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  User,
  Mail,
  Lock,
  Shield,
  Bell,
  Camera,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Activity,
  Search,
  Users,
  GraduationCap,
  TrendingUp,
  FileText,
  ShieldCheck,
  Info,
  Zap,
  X
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { toast } from 'sonner'
import OnboardingTour from '@/components/shared/OnboardingTour'

export default function AdminSettingsPage() {
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const supabase = createClient()

  const fullMasterTour = [
    // Steps 1-4: Dashboard
    { target: '#tour-admin-welcome', title: 'Foundation Control', content: 'Welcome to the Bridget Foundation Command Center.', icon: <Sparkles size={20} />, position: 'bottom' as const },
    { target: '#tour-admin-stats', title: 'Operation Metrics', content: 'Monitor active scholars and total disbursements.', icon: <Activity size={20} />, position: 'bottom' as const },
    { target: '#tour-admin-intake', title: 'The Intake Pipeline', content: 'New applications appear here for initial screening.', icon: <Search size={20} />, position: 'right' as const },
    { target: '#tour-admin-quick', title: 'Database & Invites', content: 'Manage the full database and send official invitations.', icon: <Zap size={20} />, position: 'left' as const, nextPath: '/admin/candidates' },

    // Steps 5-7: Candidates
    { target: '#tour-candidate-db', title: 'The Talent Database', content: 'Manage everyone from invited applicants to verified scholars.', icon: <Users size={20} />, position: 'bottom' as const },
    { target: '#tour-invite-btn', title: 'Invite New Candidates', content: 'Start the onboarding process for new students.', icon: <Mail size={20} />, position: 'left' as const },
    { target: '#tour-candidate-list', title: 'Review & Approve', content: 'Approve applications to move them into the scholar portal.', icon: <CheckCircle2 size={20} />, position: 'top' as const, nextPath: '/admin/students' },

    // Steps 8-10: Students
    { target: '#tour-student-db', title: 'The Scholar Portal', content: 'This is where your verified students live. You can track their scholarship status and current class.', icon: <GraduationCap size={20} />, position: 'bottom' as const },
    { target: '#tour-perf-req', title: 'Request Academic Updates', content: 'Need the latest grades? You can trigger a performance request for any student directly from this list.', icon: <TrendingUp size={20} />, position: 'left' as const, nextPath: '/admin/requests', actionLabel: 'See Data Requests' },

    // Steps 11-12: Requests
    { target: '#tour-requests-list', title: 'Change Requests', content: 'Students can request updates to their biodata. You review and approve them here.', icon: <FileText size={20} />, position: 'top' as const, nextPath: '/admin/users', actionLabel: 'Manage Team' },

    // Steps 13-14: Users
    { target: '#tour-users-list', title: 'Staff Management', content: 'Control who has administrative access to the foundation portal.', icon: <ShieldCheck size={20} />, position: 'bottom' as const, nextPath: '/admin/broadcast', actionLabel: 'Send Message' },

    // Steps 15-16: Broadcast
    { target: '#tour-broadcast-form', title: 'Mass Communication', content: 'Send alerts or news to all scholars simultaneously.', icon: <Mail size={20} />, position: 'top' as const, nextPath: '/admin/settings', actionLabel: 'My Profile' },

    // Step 17: Profile (This Page)
    { target: '#tour-profile-settings', title: 'Your Settings', content: 'Manage your personal account, security, and preferences. You can update your name and see your administrative role here.', icon: <Info size={20} />, position: 'bottom' as const }
  ]

  useEffect(() => {
    fetchProfile()
  }, [])

  async function fetchProfile() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: profileData, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    // Fallback to auth metadata if profile is empty or missing
    if (!profileData || !profileData.full_name) {
      setProfile({
        ...profileData,
        id: user.id,
        email: user.email,
        full_name: profileData?.full_name || user.user_metadata?.full_name || user.user_metadata?.name || 'Admin User',
        role: profileData?.role || 'admin'
      })
    } else {
      setProfile(profileData)
    }
    setLoading(false)
  }

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setUpdating(true)
    const formData = new FormData(e.currentTarget)
    const fullName = formData.get('fullName') as string

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: profile.id,
        full_name: fullName,
        email: profile.email,
        role: profile.role || 'admin',
        updated_at: new Date().toISOString()
      })

    if (error) {
      toast.error('Failed to update profile')
    } else {
      toast.success('Profile updated successfully')
      fetchProfile()
    }
    setUpdating(false)
  }

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordUpdating, setPasswordUpdating] = useState(false)

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()

    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match')
      return
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters')
      return
    }

    setPasswordUpdating(true)

    // 1. Verify old password by attempting a silent sign-in
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || !user.email) {
      toast.error('Session expired. Please log in again.')
      setPasswordUpdating(false)
      return
    }

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: oldPassword,
    })

    if (authError) {
      toast.error('Incorrect old password')
      setPasswordUpdating(false)
      return
    }

    // 2. Proceed with update if old password is correct
    const { error } = await supabase.auth.updateUser({ password: newPassword })

    if (error) {
      toast.error(error.message)
    } else {
      toast.success('Password updated successfully')
      setIsPasswordModalOpen(false)
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    }
    setPasswordUpdating(false)
  }

  if (loading) return (
    <div className="p-20 flex flex-col items-center justify-center gap-4">
      <Loader2 size={40} className="text-primary-500 animate-spin" />
      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest italic">Loading Profile...</p>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <OnboardingTour steps={fullMasterTour} tourKey="admin-tour" />

      <div id="tour-profile-settings" className="mb-12">
        <h1 className="text-4xl font-black text-primary-900 dark:text-white mb-2 uppercase tracking-tighter italic">Admin Settings</h1>
        <p className="text-primary-700/60 dark:text-primary-300/60 font-medium italic">Manage your account identity and security credentials.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
        <div className="space-y-6">
          <div className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 p-8 text-center relative overflow-hidden group">
            <div className="relative w-24 h-24 mx-auto mb-6">
              <div className="w-full h-full rounded-3xl bg-primary-800 flex items-center justify-center text-3xl font-black text-white shadow-xl shadow-primary-900/20">
                {profile?.full_name?.charAt(0)}
              </div>
              <button className="absolute -bottom-2 -right-2 p-2 bg-white dark:bg-primary-800 rounded-xl shadow-lg border border-primary-100 dark:border-primary-700 text-primary-400 hover:text-primary-800 transition-colors">
                <Camera size={16} />
              </button>
            </div>
            <h3 className="text-lg font-black text-primary-900 dark:text-white uppercase tracking-tight">{profile?.full_name}</h3>
            <p className="text-[10px] font-bold text-primary-500 uppercase tracking-widest mt-1 italic">{profile?.role} Access</p>
          </div>

          <div className="bg-primary-50/50 dark:bg-primary-900/10 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 p-8 space-y-4">
            <div className="flex items-center gap-3 text-primary-800 dark:text-primary-400">
              <Shield size={18} />
              <span className="text-xs font-black uppercase tracking-widest">Platform Status</span>
            </div>
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-primary-700/50 uppercase tracking-tight">Security Tier:</span>
              <span className="text-emerald-600 uppercase">Tier 3 (Master)</span>
            </div>
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-primary-700/50 uppercase tracking-tight">Login History:</span>
              <span className="text-primary-900 dark:text-white uppercase italic">View Logs</span>
            </div>
          </div>
        </div>

        <div className="md:col-span-2 space-y-8">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white dark:bg-primary-900/20 rounded-[3rem] border border-primary-100 dark:border-primary-800 p-8 md:p-12 shadow-sm"
          >
            <form onSubmit={handleUpdate} className="space-y-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-2 italic">Full Identity</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                  <input
                    name="fullName"
                    required
                    defaultValue={profile?.full_name}
                    placeholder="Your full name..."
                    className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm font-bold transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-2 italic">Email Address</label>
                <div className="relative opacity-60">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                  <input
                    disabled
                    value={profile?.email}
                    className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 text-sm font-bold cursor-not-allowed"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={updating}
                className="w-full py-5 bg-primary-800 hover:bg-primary-900 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3"
              >
                {updating ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                {updating ? 'Saving Changes...' : 'Update Profile'}
              </button>
            </form>
          </motion.div>

          <div className="bg-red-50/30 dark:bg-red-950/10 rounded-[2.5rem] border border-red-100 dark:border-red-900/30 p-8 md:p-12">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center text-red-600 shadow-sm">
                <Lock size={24} />
              </div>
              <div>
                <h4 className="text-sm font-black text-red-900 dark:text-red-200 uppercase tracking-tight">Security Credentials</h4>
                <p className="text-[10px] text-red-700/50 font-bold uppercase tracking-widest mt-0.5">Password & MFA</p>
              </div>
            </div>
            <p className="text-xs text-red-800/60 dark:text-red-400/60 font-medium italic mb-8">Change your administrative password to maintain high platform security.</p>
            <button
              onClick={() => setIsPasswordModalOpen(true)}
              className="px-8 py-3 bg-white dark:bg-primary-900 border border-red-200 dark:border-red-800 text-red-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-red-50 transition-all active:scale-95"
            >
              Change Password
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isPasswordModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !passwordUpdating && setIsPasswordModalOpen(false)}
              className="absolute inset-0 bg-primary-950/40 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-white dark:bg-primary-900 rounded-[3rem] border border-primary-100 dark:border-primary-800 p-10 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-red-500" />

              <div className="flex justify-between items-start mb-8">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-red-50 rounded-2xl flex items-center justify-center text-red-600 shadow-sm">
                    <Lock size={24} />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-primary-900 dark:text-white uppercase tracking-tighter italic">Update Security</h2>
                    <p className="text-[10px] text-primary-500 font-bold uppercase tracking-widest">Administrative Credentials</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="p-2 hover:bg-primary-50 dark:hover:bg-primary-800 rounded-xl transition-colors"
                >
                  <X size={20} className="text-primary-400" />
                </button>
              </div>

              <form onSubmit={handlePasswordChange} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-2 italic">Current Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                    <input
                      type="password"
                      required
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder="Enter current password..."
                      className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-400 outline-none text-sm font-bold transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-2 italic">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters..."
                      className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-red-500 outline-none text-sm font-bold transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-2 italic">Confirm Password</label>
                  <div className="relative">
                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password..."
                      className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-red-500 outline-none text-sm font-bold transition-all"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={passwordUpdating}
                  className="w-full py-5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3"
                >
                  {passwordUpdating ? <Loader2 size={18} className="animate-spin" /> : <Lock size={18} />}
                  {passwordUpdating ? 'Updating...' : 'Change Password'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
