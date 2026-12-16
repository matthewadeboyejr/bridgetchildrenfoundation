'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  Search,
  UserPlus,
  Mail,
  Shield,
  Loader2,
  CheckCircle2,
  AlertCircle,
  MoreVertical,
  ShieldCheck,
  GraduationCap,
  KeyRound,
  RefreshCw,
  Copy,
  X
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { inviteUser, resendUserInvite, resetUserPassword } from '@/app/actions/user-management'
import { cn } from '@/lib/utils'
import ConfirmModal from '@/components/ui/ConfirmModal'
import { toast } from 'sonner'

import OnboardingTour from '@/components/shared/OnboardingTour'
import { fullMasterTour } from '@/constants/platformTours'

interface UserProfile {
  id: string
  full_name: string | null
  email: string
  role: 'admin' | 'student'
  requires_password_reset?: boolean | null
  created_at?: string
}

type RoleFilter = 'all' | 'admin' | 'student'

export default function AdminUsers() {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [inviting, setInviting] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviteSuccess, setInviteSuccess] = useState(false)
  const [openMenu, setOpenMenu] = useState<{ user: UserProfile; top: number; right: number; openUp: boolean } | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ type: 'reset' | 'resend'; user: UserProfile } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [fallbackCredentials, setFallbackCredentials] = useState<{ email: string; tempPassword: string; warning: string } | null>(null)

  const supabase = createClient()

  useEffect(() => {
    fetchUsers()
  }, [])

  useEffect(() => {
    if (!openMenu) return
    const closeMenu = () => setOpenMenu(null)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
    }
    window.addEventListener('scroll', closeMenu, true)
    window.addEventListener('resize', closeMenu)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('scroll', closeMenu, true)
      window.removeEventListener('resize', closeMenu)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [openMenu])

  async function fetchUsers() {
    setLoading(true)
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, requires_password_reset, created_at')
      .order('created_at', { ascending: false })

    if (data) setUsers(data as UserProfile[])
    setLoading(false)
  }

  const handleToggleMenu = (e: React.MouseEvent<HTMLButtonElement>, user: UserProfile) => {
    if (openMenu?.user.id === user.id) {
      setOpenMenu(null)
      return
    }
    const rect = e.currentTarget.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < 160
    setOpenMenu({
      user,
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      right: window.innerWidth - rect.right,
      openUp
    })
  }

  const handleConfirmAction = async () => {
    if (!confirmAction) return
    setActionLoading(true)
    try {
      const result = confirmAction.type === 'reset'
        ? await resetUserPassword(confirmAction.user.id)
        : await resendUserInvite(confirmAction.user.id)

      if (result.error) {
        toast.error(result.error)
      } else {
        if (result.warning && result.tempPassword) {
          toast.warning(result.warning)
          setFallbackCredentials({
            email: result.email || confirmAction.user.email,
            tempPassword: result.tempPassword,
            warning: result.warning,
          })
        } else {
          toast.success(
            confirmAction.type === 'reset'
              ? `Password reset email sent to ${confirmAction.user.email}`
              : `Invitation resent to ${confirmAction.user.email}`
          )
        }
        setConfirmAction(null)
        await fetchUsers()
      }
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Action failed')
    } finally {
      setActionLoading(false)
    }
  }

  const handleInvite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setInviting(true)
    setInviteError(null)
    setInviteSuccess(false)

    const formData = new FormData(e.currentTarget)
    const result = await inviteUser(formData)

    if (result.error) {
      setInviteError(result.error)
    } else if (result.warning && result.tempPassword) {
      toast.warning(result.warning)
      setIsInviteModalOpen(false)
      setFallbackCredentials({
        email: result.email || (formData.get('email') as string),
        tempPassword: result.tempPassword,
        warning: result.warning,
      })
      await fetchUsers()
    } else {
      setInviteSuccess(true)
      setTimeout(() => {
        setIsInviteModalOpen(false)
        setInviteSuccess(false)
        fetchUsers()
      }, 2000)
    }
    setInviting(false)
  }

  const roleCounts = {
    all: users.length,
    admin: users.filter(u => u.role === 'admin').length,
    student: users.filter(u => u.role === 'student').length,
  }

  const filtered = users.filter(u => {
    const matchesSearch =
      u.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesRole = roleFilter === 'all' || u.role === roleFilter
    return matchesSearch && matchesRole
  })

  const roleTabs: { id: RoleFilter; label: string; count: number; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All Users', count: roleCounts.all, icon: <Users size={15} /> },
    { id: 'admin', label: 'Administrators', count: roleCounts.admin, icon: <ShieldCheck size={15} /> },
    { id: 'student', label: 'Students', count: roleCounts.student, icon: <GraduationCap size={15} /> },
  ]

  return (
    <div className="space-y-8">
      <OnboardingTour steps={fullMasterTour} tourKey="admin-tour" />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-primary-900  mb-2 uppercase tracking-tighter">User Management</h1>
          <p className="text-primary-700/60  font-medium italic">Control administrative access and institutional roles across the platform.</p>
        </div>
        <button
          onClick={() => setIsInviteModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-primary-800 text-white rounded-xl font-bold shadow-lg shadow-primary-900/10 hover:bg-primary-900 transition-all border border-primary-700"
        >
          <UserPlus size={18} />
          Invite User
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-white border border-primary-100 rounded-2xl shadow-sm w-full sm:w-fit">
          {roleTabs.map((tab) => {
            const isActive = roleFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRoleFilter(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all",
                  isActive
                    ? "bg-primary-800 text-white shadow-md shadow-primary-900/15"
                    : "text-primary-700/60 hover:text-primary-900 hover:bg-primary-50"
                )}
              >
                {tab.icon}
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums",
                    isActive ? "bg-white/20 text-white" : "bg-primary-50 text-primary-700"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            )
          })}
        </div>

        <div className="relative flex-1 lg:max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={20} />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-white  border border-primary-100  rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all shadow-sm"
          />
        </div>
      </div>

      <div id="tour-users-list" className="bg-white  rounded-[2.5rem] border border-primary-100  overflow-hidden shadow-sm min-h-[400px]">
        {loading ? (
          <div className="flex flex-col items-center justify-center p-20 gap-4">
            <Loader2 size={40} className="text-primary-500 animate-spin" />
            <p className="text-sm font-bold text-primary-700/40 uppercase tracking-widest">Accessing User Command Center...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 text-center">
            <Users size={48} className="text-primary-100 mb-4" />
            <p className="text-primary-900  font-bold text-lg mb-1">No users found</p>
            <p className="text-primary-700/60  text-sm italic font-medium underline underline-offset-4 decoration-primary-200">Start by inviting your first team member or scholar.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-primary-50 ">
                  <th className="px-8 py-6 text-[10px] font-black uppercase text-primary-700/50 tracking-[0.2em]">Member</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase text-primary-700/50 tracking-[0.2em]">Platform Role</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase text-primary-700/50 tracking-[0.2em]">Status</th>
                  <th className="px-8 py-6 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-primary-50/50 ">
                {filtered.map((user) => (
                  <tr key={user.id} className="group hover:bg-primary-50/30  transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-primary-100  flex items-center justify-center text-primary-800  font-bold group-hover:scale-110 transition-transform">
                          {user.full_name?.substring(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-primary-900 ">{user.full_name}</p>
                          <p className="text-xs text-primary-700/50  font-medium italic">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                        user.role === 'admin' ? "bg-emerald-50 text-emerald-600 border-emerald-100 " : "bg-primary-50 text-primary-600 border-primary-100 "
                      )}>
                        {user.role === 'admin' ? <ShieldCheck size={12} /> : <GraduationCap size={12} />}
                        {user.role}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                        user.requires_password_reset
                          ? "bg-amber-50 text-amber-700 border-amber-100"
                          : "bg-emerald-50 text-emerald-700 border-emerald-100"
                      )}>
                        {user.requires_password_reset ? 'Pending Reset' : 'Active'}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <button
                        type="button"
                        onClick={(e) => handleToggleMenu(e, user)}
                        aria-label={`Actions for ${user.full_name || user.email}`}
                        aria-expanded={openMenu?.user.id === user.id}
                        className={cn(
                          "inline-flex items-center justify-center p-2.5 rounded-xl transition-all ml-auto",
                          openMenu?.user.id === user.id
                            ? "bg-primary-800 text-white shadow-sm"
                            : "text-primary-400 hover:bg-primary-50 hover:text-primary-800"
                        )}
                      >
                        <MoreVertical size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Row Actions Dropdown */}
      <AnimatePresence>
        {openMenu && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setOpenMenu(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: openMenu.openUp ? 6 : -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: openMenu.openUp ? 6 : -6 }}
              transition={{ duration: 0.12 }}
              style={{
                position: 'fixed',
                right: openMenu.right,
                ...(openMenu.openUp
                  ? { bottom: window.innerHeight - openMenu.top }
                  : { top: openMenu.top }),
              }}
              className="z-50 w-56 bg-white rounded-2xl border border-primary-100 shadow-2xl p-2 space-y-1"
            >
              <button
                type="button"
                onClick={() => {
                  setConfirmAction({ type: 'reset', user: openMenu.user })
                  setOpenMenu(null)
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-primary-900 hover:bg-primary-50 transition-colors text-left"
              >
                <KeyRound size={15} className="text-amber-600" />
                Reset Password
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmAction({ type: 'resend', user: openMenu.user })
                  setOpenMenu(null)
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold text-primary-900 hover:bg-primary-50 transition-colors text-left"
              >
                <RefreshCw size={15} className="text-emerald-600" />
                Resend Invite
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={Boolean(confirmAction)}
        onClose={() => !actionLoading && setConfirmAction(null)}
        onConfirm={handleConfirmAction}
        isLoading={actionLoading}
        type="info"
        title={confirmAction?.type === 'reset' ? 'Reset User Password' : 'Resend Invitation'}
        description={
          confirmAction?.type === 'reset'
            ? `Generate a new temporary password for ${confirmAction?.user.full_name || confirmAction?.user.email}? An email will be sent and they will be required to set a new password on their next sign-in.`
            : `Send a new invitation email with fresh temporary login credentials to ${confirmAction?.user.email}?`
        }
        confirmText={confirmAction?.type === 'reset' ? 'Reset & Email' : 'Resend Invite'}
      />

      {/* Fallback Temporary Credentials Modal (shown if email delivery fails) */}
      <AnimatePresence>
        {fallbackCredentials && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFallbackCredentials(null)}
              className="absolute inset-0 bg-primary-950/50 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-[2.5rem] shadow-2xl border border-primary-100 p-6 sm:p-8 space-y-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <AlertCircle size={22} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-primary-900 uppercase tracking-tight">Email Delivery Failed</h3>
                    <p className="text-[10px] font-bold text-primary-700/50 uppercase tracking-widest">Manual Credential Share</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFallbackCredentials(null)}
                  className="p-2 text-primary-400 hover:text-primary-800 rounded-xl"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 bg-amber-50 border border-amber-100 rounded-2xl text-xs font-medium text-amber-800">
                {fallbackCredentials.warning}
              </div>

              <div className="p-5 bg-primary-50/60 border border-primary-100 rounded-2xl space-y-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">User Email</p>
                  <p className="text-sm font-bold text-primary-900">{fallbackCredentials.email}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Temporary Password</p>
                  <div className="flex items-center justify-between gap-3 mt-1">
                    <code className="text-base font-black text-primary-900 bg-white px-3 py-1.5 rounded-xl border border-primary-100">
                      {fallbackCredentials.tempPassword}
                    </code>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(fallbackCredentials.tempPassword)
                        toast.success('Temporary password copied')
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-primary-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-primary-900 transition-all"
                    >
                      <Copy size={13} />
                      Copy
                    </button>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setFallbackCredentials(null)}
                className="w-full py-3.5 bg-primary-800 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-primary-900 transition-all"
              >
                Done
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invite Modal */}
      <AnimatePresence>
        {isInviteModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !inviting && setIsInviteModalOpen(false)}
              className="absolute inset-0 bg-primary-950/40 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md max-h-[90vh] overflow-y-auto bg-white  rounded-[2.5rem] shadow-2xl border border-white/20"
            >
              <div className="p-8 md:p-10 text-center">
                <div className="inline-flex p-4 bg-primary-50  rounded-2xl mb-6 text-primary-800 ">
                  <UserPlus size={32} />
                </div>
                <h3 className="text-2xl font-black text-primary-900  uppercase tracking-tighter mb-2">Secure Invitation</h3>
                <p className="text-sm text-primary-700/60  mb-8 font-medium">Provision a new account with specific access rights.</p>

                <form onSubmit={handleInvite} className="space-y-6 text-left">
                  <div className="space-y-2 text-left">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 px-2">Member Name</label>
                    <div className="relative">
                      <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={18} />
                      <input
                        name="full_name"
                        type="text"
                        required
                        placeholder="e.g., Jane Smith"
                        className="w-full pl-12 pr-4 py-4 bg-primary-50  border border-primary-100  rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 transition-all text-sm font-medium"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 px-2">Email Identity</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={18} />
                      <input
                        name="email"
                        type="email"
                        required
                        placeholder="email@example.com"
                        className="w-full pl-12 pr-4 py-4 bg-primary-50  border border-primary-100  rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 transition-all text-sm font-medium"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 px-2">Access Role</label>
                    <div className="relative">
                      <Shield className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-400" size={18} />
                      <select
                        name="role"
                        className="w-full pl-12 pr-4 py-4 bg-primary-50  border border-primary-100  rounded-2xl outline-none focus:ring-2 focus:ring-primary-800 transition-all text-sm font-bold appearance-none text-primary-900 "
                        defaultValue="student"
                      >
                        <option value="student">Student / Scholar</option>
                        <option value="admin">Master Administrator</option>
                      </select>
                    </div>
                  </div>

                  {inviteError && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-2xl flex items-center gap-3 text-xs font-bold animate-in fade-in slide-in-from-top-2">
                      <AlertCircle size={16} />
                      {inviteError}
                    </div>
                  )}

                  {inviteSuccess && (
                    <div className="p-4 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center gap-3 text-xs font-bold animate-in fade-in slide-in-from-top-2">
                      <CheckCircle2 size={16} />
                      Invitation dispatched successfully!
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setIsInviteModalOpen(false)}
                      disabled={inviting}
                      className="flex-1 py-4 bg-gray-50 text-gray-400 rounded-2xl font-bold text-sm hover:bg-gray-100 transition-all disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={inviting || inviteSuccess}
                      className="flex-2 py-4 bg-primary-800 text-white rounded-2xl font-bold text-sm hover:bg-primary-900 transition-all shadow-xl shadow-primary-900/20 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {inviting ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Processing...
                        </>
                      ) : (
                        'Dispatch Invitation'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
