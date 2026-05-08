'use client'

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  User, 
  Mail, 
  Phone, 
  Save, 
  CheckCircle2, 
  Loader2, 
  Lock, 
  KeyRound, 
  Eye, 
  EyeOff,
  Settings,
  ShieldCheck,
  AlertCircle
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'

export default function ProfilePage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [profile, setProfile] = useState<any>(null)
  const [message, setMessage] = useState({ type: '', text: '' })
  
  // Password State
  const [showPasswordFields, setShowPasswordFields] = useState(false)
  const [showOldPassword, setShowOldPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  
  const supabase = createClient()

  useEffect(() => {
    async function fetchProfile() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      setProfile(data)
      setLoading(false)
    }
    fetchProfile()
  }, [])

  const handleUpdateProfile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })

    const formData = new FormData(e.currentTarget)
    const fullName = formData.get('full_name') as string
    const phone = formData.get('phone') as string
    
    // 1. Update Profile Info
    const { error: profileError } = await supabase
      .from('profiles')
      .update({ 
        full_name: fullName,
        phone: phone 
      })
      .eq('id', profile.id)

    if (profileError) {
      setMessage({ type: 'error', text: 'Failed to update profile details' })
      setSaving(false)
      return
    }

    // 2. Handle Password Change if toggled
    if (showPasswordFields) {
      const newPassword = formData.get('new_password') as string
      const confirmPassword = formData.get('confirm_password') as string

      if (newPassword !== confirmPassword) {
        setMessage({ type: 'error', text: 'New passwords do not match!' })
        setSaving(false)
        return
      }

      if (newPassword.length < 6) {
        setMessage({ type: 'error', text: 'Password must be at least 6 characters' })
        setSaving(false)
        return
      }

      const { error: authError } = await supabase.auth.updateUser({
        password: newPassword
      })

      if (authError) {
        setMessage({ type: 'error', text: 'Security update failed: ' + authError.message })
        setSaving(false)
        return
      }
    }

    setMessage({ type: 'success', text: 'Profile and security settings updated!' })
    setProfile({ ...profile, full_name: fullName, phone: phone })
    setSaving(false)
    setShowPasswordFields(false)
  }

  if (loading) return <div className="p-20 text-center text-primary-700/50 uppercase tracking-widest font-bold text-xs">Synchronizing Identity...</div>

  return (
    <div className="max-w-4xl mx-auto space-y-10 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-primary-900 dark:text-white mb-2 uppercase tracking-tighter italic">Account Settings</h1>
          <p className="text-primary-700/60 dark:text-primary-300/60 font-medium">Manage your identity and security protocols.</p>
        </div>
        <div className="w-16 h-16 rounded-3xl bg-primary-800 flex items-center justify-center text-white shadow-xl shadow-primary-900/20">
          <Settings size={32} />
        </div>
      </div>

      <AnimatePresence>
        {message.text && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={cn(
              "p-6 rounded-[2rem] flex items-center gap-4 font-bold shadow-2xl",
              message.type === 'success' ? 'bg-emerald-600 text-white shadow-emerald-900/20' : 'bg-red-600 text-white shadow-red-900/20'
            )}
          >
            {message.type === 'success' ? <ShieldCheck size={24} /> : <AlertCircle size={24} />}
            <span className="text-sm tracking-tight">{message.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleUpdateProfile} className="space-y-8">
        {/* Identity Card */}
        <div className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 overflow-hidden shadow-sm">
          <div className="p-8 md:p-12 space-y-10">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 rounded-[2rem] bg-primary-100 dark:bg-primary-800 flex items-center justify-center text-primary-800 dark:text-primary-300 text-4xl font-black shadow-inner">
                {profile?.full_name?.substring(0, 1).toUpperCase() || 'S'}
              </div>
              <div>
                <h2 className="text-2xl font-black text-primary-900 dark:text-white uppercase tracking-tighter italic">{profile?.full_name}</h2>
                <p className="text-sm text-primary-700/50 font-bold uppercase tracking-widest flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Active Scholar Account
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={18} />
                  <input
                    name="full_name"
                    type="text"
                    defaultValue={profile?.full_name}
                    required
                    className="w-full pl-12 pr-4 py-4 bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all font-bold"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={18} />
                  <input
                    name="phone"
                    type="text"
                    defaultValue={profile?.phone}
                    required
                    className="w-full pl-12 pr-4 py-4 bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all font-bold"
                  />
                </div>
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Email Identity (ReadOnly)</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={18} />
                  <input
                    type="email"
                    defaultValue={profile?.email}
                    disabled
                    className="w-full pl-12 pr-4 py-4 bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl text-sm transition-all opacity-60 cursor-not-allowed font-bold"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Security Section */}
        <div className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 overflow-hidden shadow-sm">
          <div className="p-8 md:p-12 space-y-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center text-amber-600">
                  <Lock size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-primary-900 dark:text-white uppercase tracking-tight">Security Credentials</h3>
                  <p className="text-[10px] text-primary-700/50 font-bold uppercase tracking-widest">Update your access key</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordFields(!showPasswordFields)}
                className={cn(
                  "px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                  showPasswordFields ? "bg-red-50 text-red-600 border border-red-100" : "bg-primary-800 text-white shadow-lg shadow-primary-900/20"
                )}
              >
                {showPasswordFields ? 'Cancel Reset' : 'Change Password'}
              </button>
            </div>

            <AnimatePresence mode='wait'>
              {showPasswordFields && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden space-y-6"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">New Password</label>
                      <div className="relative">
                        <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={18} />
                        <input
                          name="new_password"
                          type={showNewPassword ? "text" : "password"}
                          className="w-full pl-12 pr-12 py-4 bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all font-bold"
                          placeholder="••••••••"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-primary-400 hover:text-primary-800"
                        >
                          {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Confirm New Password</label>
                      <div className="relative">
                        <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={18} />
                        <input
                          name="confirm_password"
                          type={showNewPassword ? "text" : "password"}
                          className="w-full pl-12 pr-4 py-4 bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all font-bold"
                          placeholder="••••••••"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/20 rounded-2xl border border-amber-100 dark:border-amber-900/50 flex gap-3">
                    <AlertCircle className="text-amber-600 shrink-0" size={18} />
                    <p className="text-[10px] text-amber-800 dark:text-amber-400 font-bold uppercase tracking-tight leading-relaxed">
                      Security Protocol: Changing your password will affect all active sessions. Please ensure you remember your new credentials before saving.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-3 px-10 py-5 bg-primary-800 hover:bg-primary-900 disabled:opacity-50 text-white rounded-3xl font-black uppercase tracking-widest transition-all shadow-2xl shadow-primary-900/40 hover:scale-105 active:scale-95 group"
          >
            {saving ? <Loader2 size={24} className="animate-spin" /> : <Save size={24} className="group-hover:rotate-12 transition-transform" />}
            Sync & Save Changes
          </button>
        </div>
      </form>
    </div>
  )
}
