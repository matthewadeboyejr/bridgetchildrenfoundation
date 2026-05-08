'use client'

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { 
  Wallet, 
  Building2, 
  User, 
  CreditCard, 
  Save, 
  CheckCircle2, 
  Loader2, 
  History,
  Info,
  DollarSign
} from 'lucide-react'
import OnboardingTour from '@/components/shared/OnboardingTour'
import { studentMasterTour } from '@/constants/platformTours'
import { createClient } from '@/utils/supabase/client'

export default function FinancialsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [bankDetails, setBankDetails] = useState({
    accountName: '',
    accountNumber: '',
    bankName: ''
  })
  const [history, setHistory] = useState<any[]>([])
  
  const supabase = createClient()

  useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch Profile (Bank Details)
      const { data: profile } = await supabase
        .from('profiles')
        .select('bank_details')
        .eq('id', user.id)
        .single()

      if (profile?.bank_details) {
        setBankDetails({
          accountName: profile.bank_details.accountName || '',
          accountNumber: profile.bank_details.accountNumber || '',
          bankName: profile.bank_details.bankName || ''
        })
      }

      // Fetch Disbursement History
      const { data: payments } = await supabase
        .from('stipend_disbursements')
        .select('*')
        .eq('student_id', user.id)
        .order('payment_date', { ascending: false })

      if (payments) setHistory(payments)
      setLoading(false)
    }
    fetchData()
  }, [])

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage({ type: '', text: '' })

    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase
      .from('profiles')
      .update({ bank_details: bankDetails })
      .eq('id', user?.id)

    if (error) {
      setMessage({ type: 'error', text: 'Failed to update bank details' })
    } else {
      setMessage({ type: 'success', text: 'Bank details updated successfully!' })
    }
    setSaving(false)
  }

  if (loading) return <div className="p-20 text-center text-primary-700/50 uppercase tracking-widest font-bold text-xs">Loading financials...</div>

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-20">
      <OnboardingTour steps={studentMasterTour} tourKey="student-tour" />
      <div>
        <h1 className="text-3xl font-bold text-primary-900 dark:text-white mb-2 uppercase tracking-tighter italic">Financials</h1>
        <p className="text-primary-700/60 dark:text-primary-300/60 font-medium">Manage your bank information and track your stipend history.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Left Column: Bank Details Form */}
        <div id="tour-bank-details" className="lg:col-span-2 space-y-8">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border-2 border-primary-100 dark:border-primary-800 p-8 md:p-10 shadow-xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary-100 dark:bg-primary-800/20 rounded-full blur-3xl -mr-16 -mt-16" />
            
            <form onSubmit={handleSaveBank} className="relative z-10 space-y-8">
              <div className="flex items-center gap-4 mb-2">
                <div className="w-12 h-12 bg-primary-100 dark:bg-primary-800 rounded-2xl flex items-center justify-center text-primary-800 dark:text-primary-300">
                  <Building2 size={24} />
                </div>
                <div>
                  <h3 className="text-lg font-black text-primary-900 dark:text-white uppercase tracking-tight leading-none">Bank Account Details</h3>
                  <p className="text-xs font-bold text-primary-700/50 dark:text-primary-300/50 uppercase tracking-widest mt-1 italic">Used for stipend disbursements</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Account Name</label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                    <input 
                      required
                      value={bankDetails.accountName}
                      onChange={(e) => setBankDetails({...bankDetails, accountName: e.target.value})}
                      placeholder="e.g. JOHN DOE"
                      className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm font-bold uppercase transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Account Number</label>
                  <div className="relative">
                    <CreditCard className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                    <input 
                      required
                      maxLength={10}
                      value={bankDetails.accountNumber}
                      onChange={(e) => setBankDetails({...bankDetails, accountNumber: e.target.value})}
                      placeholder="10 Digits"
                      className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm font-bold transition-all"
                    />
                  </div>
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 dark:text-primary-300/50 ml-2">Bank Name</label>
                  <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-primary-300" size={18} />
                    <input 
                      required
                      value={bankDetails.bankName}
                      onChange={(e) => setBankDetails({...bankDetails, bankName: e.target.value})}
                      placeholder="e.g. GTBANK, FIRST BANK"
                      className="w-full bg-primary-50/50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-primary-800 outline-none text-sm font-bold uppercase transition-all"
                    />
                  </div>
                </div>
              </div>

              {message.text && (
                <div className={`flex items-center gap-3 p-4 rounded-xl text-xs font-bold ${
                  message.type === 'success' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-red-50 text-red-600 border border-red-100'
                }`}>
                  {message.type === 'success' ? <CheckCircle2 size={16} /> : <Info size={16} />}
                  {message.text}
                </div>
              )}

              <button 
                type="submit"
                disabled={saving}
                className="w-full py-5 bg-primary-800 hover:bg-primary-900 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3"
              >
                {saving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Saving Details...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    Update Bank Information
                  </>
                )}
              </button>
            </form>
          </motion.div>

          <div id="tour-payment-history" className="space-y-6">
            <h3 className="text-xl font-bold text-primary-900 dark:text-white flex items-center gap-2">
              <History size={24} className="text-primary-800" />
              Payment History
            </h3>
            
            {history.length === 0 ? (
              <div className="p-12 text-center bg-white dark:bg-primary-900/20 rounded-[2rem] border border-primary-100 dark:border-primary-800">
                <Wallet size={48} className="mx-auto text-primary-100 mb-4" />
                <p className="font-bold text-primary-700/50 uppercase tracking-widest text-sm">No payment records found yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {history.map((payment) => (
                  <div key={payment.id} className="bg-white dark:bg-primary-900/20 rounded-[1.5rem] border border-primary-50 dark:border-primary-800 p-6 flex items-center justify-between group hover:shadow-md transition-all">
                    <div className="flex items-center gap-6">
                      <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
                        <DollarSign size={24} />
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-primary-900 dark:text-white uppercase tracking-tight">{payment.term} - {payment.session}</h4>
                        <p className="text-xs font-bold text-primary-700/50 dark:text-primary-300/50">{new Date(payment.payment_date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    
                    <div className="text-right">
                      <p className="text-2xl font-black text-emerald-600 italic">
                        ₦{payment.amount.toLocaleString()}
                      </p>
                      <p className="text-[10px] font-black text-emerald-700/50 uppercase tracking-widest">Disbursed</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Info/Status */}
        <div className="space-y-8">
          <div className="bg-amber-50 rounded-[2rem] p-8 border border-amber-100 space-y-4">
            <Info size={32} className="text-amber-600" />
            <h4 className="text-sm font-black text-amber-900 uppercase tracking-tight">Security Reminder</h4>
            <p className="text-xs font-medium text-amber-800/70 leading-relaxed italic">
              Ensure your bank details are correct. The Bridget Foundation is not responsible for funds sent to incorrectly provided accounts. Only update your details if there is a change in your banking status.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
