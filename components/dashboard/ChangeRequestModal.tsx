'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X,
  Send,
  AlertCircle,
  CheckCircle2,
  Loader2,
  FileText,
  MapPin,
  Phone,
  User,
  Calendar
} from 'lucide-react'
import { submitChangeRequest } from '@/app/actions/requests'
import { toast } from 'sonner'

import { createClient } from '@/utils/supabase/client'

interface ChangeRequestModalProps {
  isOpen: boolean
  onClose: () => void
  currentBiodata: any
}

export default function ChangeRequestModal({ isOpen, onClose, currentBiodata }: ChangeRequestModalProps) {
  const [reason, setReason] = useState('')
  const [changes, setChanges] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const supabase = createClient()

  const handleFieldChange = (field: string, value: string) => {
    setChanges(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const handleFileUpload = async (userId: string) => {
    if (!file) return null
    const fileExt = file.name.split('.').pop()
    const fileName = `${userId}/${Date.now()}.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('request_proofs')
      .upload(fileName, file)

    if (uploadError) throw uploadError
    return fileName
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (Object.keys(changes).length === 0) {
      toast.error('Please modify at least one field')
      return
    }
    if (!reason.trim()) {
      toast.error('Please provide a reason for the change')
      return
    }

    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Unauthorized')

      let proofUrl = undefined
      if (file) {
        proofUrl = await handleFileUpload(user.id)
      }

      const result = await submitChangeRequest(changes, reason, proofUrl || undefined)
      if (result.success) {
        toast.success('Change request submitted successfully. Admin will review it shortly.')
        onClose()
      } else {
        toast.error(result.error || 'Failed to submit request')
      }
    } catch (err: any) {
      toast.error(err.message || 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-primary-950/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-2xl bg-white dark:bg-primary-900 rounded-[2.5rem] shadow-2xl overflow-hidden border border-primary-100 dark:border-primary-800"
          >
            {/* Header */}
            <div className="p-8 border-b border-primary-50 dark:border-primary-800 flex items-center justify-between bg-primary-50/30">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary-100 dark:bg-primary-800 flex items-center justify-center text-primary-800 dark:text-primary-300">
                  <FileText size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-primary-900 dark:text-white uppercase tracking-tight italic">Request Data Change</h3>
                  <p className="text-[10px] font-bold text-primary-500 uppercase tracking-widest mt-0.5">Official Record Update Request</p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-3 hover:bg-primary-100 dark:hover:bg-primary-800 rounded-2xl transition-colors text-primary-400"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
              <div className="bg-amber-50 dark:bg-amber-950/30 p-6 rounded-3xl border border-amber-100 dark:border-amber-900/50 flex gap-4">
                <AlertCircle className="text-amber-600 shrink-0" size={20} />
                <p className="text-xs font-medium text-amber-800 dark:text-amber-200 leading-relaxed italic">
                  Note: Only modify the fields you want to update. Upload supporting documents (ID card, Affidavit, etc.) if changing core identity fields like DOB or Gender.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Core Identity (New) */}
                <div className="space-y-6">
                  <h4 className="text-[10px] font-black text-primary-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                    <User size={12} className="text-primary-400" />
                    Gender
                  </h4>
                  <select
                    defaultValue={currentBiodata?.gender}
                    onChange={(e) => handleFieldChange('gender', e.target.value)}
                    className="w-full px-5 py-4 bg-primary-50/50 dark:bg-primary-800/30 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div className="space-y-6">
                  <h4 className="text-[10px] font-black text-primary-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                    <Calendar size={12} className="text-primary-400" />
                    Date of Birth
                  </h4>
                  <input
                    type="date"
                    defaultValue={currentBiodata?.dob}
                    onChange={(e) => handleFieldChange('dob', e.target.value)}
                    className="w-full px-5 py-4 bg-primary-50/50 dark:bg-primary-800/30 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all"
                  />
                </div>

                <div className="space-y-6">
                  <h4 className="text-[10px] font-black text-primary-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                    <MapPin size={12} className="text-primary-400" />
                    Residential Address
                  </h4>
                  <textarea
                    defaultValue={currentBiodata?.contact_address}
                    onChange={(e) => handleFieldChange('contact_address', e.target.value)}
                    placeholder="Enter new address..."
                    className="w-full px-5 py-4 bg-primary-50/50 dark:bg-primary-800/30 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all min-h-[100px] resize-none"
                  />
                </div>

                <div className="space-y-6">
                  <h4 className="text-[10px] font-black text-primary-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                    <Phone size={12} className="text-primary-400" />
                    Guardian Phone
                  </h4>
                  <input
                    type="text"
                    defaultValue={currentBiodata?.guardian_phone}
                    onChange={(e) => handleFieldChange('guardian_phone', e.target.value)}
                    placeholder="080..."
                    className="w-full px-5 py-4 bg-primary-50/50 dark:bg-primary-800/30 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all"
                  />
                </div>
              </div>

              {/* Reason & Proof */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-primary-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                    <FileText size={12} className="text-primary-400" />
                    Reason for Change
                  </h4>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Please explain why you need to update these records..."
                    required
                    className="w-full px-5 py-4 bg-primary-50/50 dark:bg-primary-800/30 border border-primary-100 dark:border-primary-800 rounded-2xl focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all min-h-[120px] resize-none"
                  />
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-primary-900 dark:text-white uppercase tracking-[0.2em] flex items-center gap-2">
                    <CheckCircle2 size={12} className="text-primary-400" />
                    Supporting Document (Optional)
                  </h4>
                  <div className="relative h-[120px] bg-primary-50/50 dark:bg-primary-800/30 border-2 border-dashed border-primary-100 dark:border-primary-800 rounded-2xl flex flex-col items-center justify-center p-4 transition-all hover:border-primary-400 group overflow-hidden">
                    <input
                      type="file"
                      onChange={(e) => setFile(e.target.files?.[0] || null)}
                      className="absolute inset-0 opacity-0 cursor-pointer z-10"
                      accept=".pdf,image/*"
                    />
                    {file ? (
                      <div className="text-center">
                        <CheckCircle2 size={24} className="text-emerald-500 mx-auto mb-2" />
                        <p className="text-[10px] font-bold text-primary-800 dark:text-white truncate max-w-[200px]">{file.name}</p>
                      </div>
                    ) : (
                      <>
                        <div className="w-10 h-10 rounded-xl bg-white dark:bg-primary-800 flex items-center justify-center text-primary-400 group-hover:text-primary-800 transition-colors mb-2">
                          <Send size={20} className="-rotate-45" />
                        </div>
                        <p className="text-[10px] font-black text-primary-400 uppercase tracking-widest">Click to upload proof</p>
                      </>
                    )}
                  </div>
                  <p className="text-[9px] text-primary-400 italic">PDF or Images (Max 5MB). Useful for name/DOB changes.</p>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-5 bg-primary-800 text-white rounded-3xl font-black uppercase tracking-widest text-xs hover:bg-primary-900 transition-all flex items-center justify-center gap-3 shadow-xl shadow-primary-900/20 active:scale-[0.98] disabled:opacity-50"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                Submit Change Request
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
