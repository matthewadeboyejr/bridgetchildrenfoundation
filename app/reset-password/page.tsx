'use client'

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Navbar } from '@/components/landing/Navbar'
import { Footer } from '@/components/landing/Footer'
import { 
  Lock, 
  ShieldCheck, 
  ArrowRight, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Eye,
  EyeOff
} from 'lucide-react'
import { updatePasswordAndClearFlag } from '@/app/actions/auth'

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [redirectPath, setRedirectPath] = useState<string | null>(null)

  useEffect(() => {
    if (!redirectPath) return
    const timer = setTimeout(() => {
      window.location.assign(redirectPath)
    }, 1200)
    return () => clearTimeout(timer)
  }, [redirectPath])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const result = await updatePasswordAndClearFlag(password)
      if (result.success) {
        const targetPath = result.role === 'admin' ? '/admin' : '/dashboard'
        setRedirectPath(targetPath)
      } else {
        setError(result.error || 'Failed to update password')
      }
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-white  pt-32 pb-24">
      <Navbar />

      <div className="container mx-auto px-6 max-w-xl">
        <div className="text-center mb-12">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="w-16 h-16 bg-primary-100  rounded-2xl flex items-center justify-center mx-auto mb-6">
              <ShieldCheck size={32} className="text-primary-600" />
            </div>
            <h1 className="text-4xl font-bold text-primary-900  mb-4 uppercase tracking-tighter italic">
              Secure Your <span className="text-primary-500 not-italic font-black">Account.</span>
            </h1>
            <p className="text-primary-700/60  font-medium italic">
              For your security, you must update your temporary password before accessing the dashboard.
            </p>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-primary-50  rounded-[3rem] p-8 md:p-12 border border-primary-100  shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary-100  rounded-full blur-3xl -mr-16 -mt-16" />

          {redirectPath ? (
            <div className="text-center py-8">
              <div className="bg-emerald-100 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg border-4 border-emerald-50">
                <CheckCircle2 size={36} className="text-emerald-600" />
              </div>
              <h2 className="text-2xl font-black text-emerald-900 mb-4 uppercase tracking-tight">Security Updated!</h2>
              <p className="text-emerald-800/70 font-medium mb-6">Your password has been securely changed. Redirecting to your dashboard...</p>
              <Loader2 size={24} className="text-emerald-600 animate-spin mx-auto mb-6" />
              <a
                href={redirectPath}
                className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary-800 hover:text-primary-600 underline underline-offset-4"
              >
                Continue now <ArrowRight size={14} />
              </a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">New Secure Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min. 8 characters"
                    className="w-full bg-white  border border-primary-100  rounded-2xl py-4 pl-12 pr-12 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-primary-300 hover:text-primary-600 transition-colors"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Confirm New Password</label>
                <div className="relative">
                  <CheckCircle2 className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                  <input
                    required
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full bg-white  border border-primary-100  rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all"
                  />
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-xs font-bold">
                  <AlertCircle size={16} /> {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-5 bg-primary-800 hover:bg-primary-900 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3"
              >
                {loading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Updating Security...
                  </>
                ) : (
                  <>
                    Update Password & Access Dashboard <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          )}
        </motion.div>
      </div>

      <Footer />
    </main>
  )
}
