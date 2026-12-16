'use client'

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  User,
  Mail,
  MapPin,
  Phone,
  Building2,
  Calendar,
  Globe,
  Map,
  Users,
  Info,
  ShieldCheck,
  GraduationCap
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'
import ChangeRequestModal from '@/components/dashboard/ChangeRequestModal'
import { getStudentSelfOnboardingData } from '@/app/actions/admin'
import OnboardingTour from '@/components/shared/OnboardingTour'
import { studentMasterTour } from '@/constants/platformTours'

export default function BiodataPage() {
  const [loading, setLoading] = useState(true)
  const [biodata, setBiodata] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [pendingRequest, setPendingRequest] = useState<any>(null)
  const supabase = createClient()

  useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      setProfile(profileData)

      const { data: biodataData } = await supabase
        .from('student_biodata')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle()

      let mergedBiodata: Record<string, any> = {
        ...(biodataData || {}),
        school_name: biodataData?.school_name || profileData?.school_name,
        school_type: biodataData?.school_type || profileData?.school_type,
      }

      // If school info is missing, use the server action to get onboarding data (bypasses RLS)
      if (!mergedBiodata.school_name || !mergedBiodata.school_address) {
        const candidate = await getStudentSelfOnboardingData()
        if (candidate) {
          mergedBiodata = {
            ...mergedBiodata,
            school_name: mergedBiodata.school_name || candidate.school_name,
            school_type: mergedBiodata.school_type || candidate.school_type,
            school_address: mergedBiodata.school_address || candidate.school_address,
            school_contact_number: mergedBiodata.school_contact_number || candidate.school_contact_number,
          }
        }
      }
      setBiodata(mergedBiodata)

      // Check for pending requests
      const { data: reqData } = await supabase
        .from('change_requests')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'pending')
        .maybeSingle()

      setPendingRequest(reqData)
      setLoading(false)
    }
    fetchData()
  }, [])

  if (loading) return (
    <div className="p-20 flex flex-col items-center justify-center gap-4">
      <div className="w-10 h-10 border-4 border-primary-100 border-t-primary-800 rounded-full animate-spin" />
      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest italic">Fetching Bio Records...</p>
    </div>
  )

  const DataRow = ({ label, value, icon: Icon }: { label: string, value: string, icon?: any }) => (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-primary-400">
        {Icon && <Icon size={12} className="text-primary-300" />}
        {label}
      </div>
      <p className="text-sm font-bold text-primary-900  bg-primary-50/50  px-4 py-3 rounded-xl border border-primary-100  min-h-[44px] flex items-center">
        {value || 'Not Provided'}
      </p>
    </div>
  )

  return (
    <div id="tour-biodata-review" className="max-w-6xl mx-auto space-y-10 pb-20">
      <OnboardingTour steps={studentMasterTour} tourKey="student-tour" />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-primary-900  mb-2 uppercase tracking-tighter italic">Student Bio Data</h1>
          <p className="text-primary-700/60  font-medium text-sm flex items-center gap-2">
            <Info size={16} className="text-primary-400" />
            Verified records submitted during your scholarship onboarding.
          </p>
        </div>
        <div className="flex items-center gap-4">
          {pendingRequest && (
            <div className="bg-amber-50 border border-amber-100 px-6 py-3 rounded-2xl flex items-center gap-3">
              <div className="w-2 h-2 bg-amber-500 rounded-full animate-ping" />
              <div>
                <p className="text-[10px] font-black text-amber-800 uppercase tracking-widest leading-tight">Change Pending</p>
                <p className="text-[9px] font-bold text-amber-600/70 uppercase tracking-tight">Awaiting Admin Review</p>
              </div>
            </div>
          )}
          <div className="bg-emerald-50 border border-emerald-100 px-6 py-3 rounded-2xl flex items-center gap-3">
            <ShieldCheck className="text-emerald-600" size={20} />
            <div>
              <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest leading-tight">Identity Verified</p>
              <p className="text-[9px] font-bold text-emerald-600/70 uppercase">Official Record Locked</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* Personal Information */}
        <section className="bg-white  rounded-[2.5rem] border border-primary-100  p-8 md:p-12 shadow-sm space-y-10">
          <div className="flex items-center gap-4 border-b border-primary-50  pb-6">
            <div className="w-12 h-12 rounded-2xl bg-primary-100  flex items-center justify-center text-primary-800  shadow-sm">
              <User size={24} />
            </div>
            <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Basic Information</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <DataRow label="Registration Number" value={biodata?.reg_no} icon={ShieldCheck} />
            <DataRow label="Date of Birth" value={biodata?.dob} icon={Calendar} />
            <DataRow label="Gender" value={biodata?.gender} icon={Users} />
            <DataRow label="Home Town" value={biodata?.home_town} icon={Map} />
            <DataRow label="State of Origin" value={biodata?.state} icon={MapPin} />
            <DataRow label="LGA / City" value={biodata?.lga} icon={Building2} />
            <div className="md:col-span-2 lg:col-span-3">
              <DataRow label="Residential Address" value={biodata?.contact_address} icon={MapPin} />
            </div>
          </div>
        </section>

        {/* Guardian Details */}
        <section className="bg-white  rounded-[2.5rem] border border-primary-100  p-8 md:p-12 shadow-sm space-y-10">
          <div className="flex items-center gap-4 border-b border-primary-50  pb-6">
            <div className="w-12 h-12 rounded-2xl bg-amber-50  flex items-center justify-center text-amber-600 shadow-sm">
              <Users size={24} />
            </div>
            <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Guardian Details</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <DataRow label="Guardian Name" value={biodata?.guardian_name} />
            <DataRow label="Guardian Phone" value={biodata?.guardian_phone} icon={Phone} />
            <DataRow label="Relationship" value={biodata?.guardian_relationship} />
          </div>
        </section>

        {/* Educational Background */}
        <section className="bg-white  rounded-[2.5rem] border border-primary-100  p-8 md:p-12 shadow-sm space-y-10">
          <div className="flex items-center gap-4 border-b border-primary-50  pb-6">
            <div className="w-12 h-12 rounded-2xl bg-primary-100  flex items-center justify-center text-primary-800 shadow-sm">
              <GraduationCap size={24} />
            </div>
            <h3 className="text-xl font-black text-primary-900  uppercase tracking-tight italic">Educational Background</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <DataRow label="Institution Name" value={biodata?.school_name} icon={Building2} />
            <DataRow label="Institution Type" value={biodata?.school_type} icon={GraduationCap} />
            <DataRow label="Current Level / Class" value={profile?.current_class} icon={GraduationCap} />
            <div className="md:col-span-2">
              <DataRow label="School Address" value={biodata?.school_address} icon={MapPin} />
            </div>
            <DataRow label="School Contact" value={biodata?.school_contact_number} icon={Phone} />
          </div>
        </section>

        {/* Security Notice */}
        <div className="p-8 bg-primary-900 rounded-[2.5rem] text-white space-y-4">
          <p className="text-[10px] font-black uppercase tracking-widest text-primary-400">Security Notice</p>
          <p className="text-xs font-medium text-primary-100 leading-relaxed">
            {pendingRequest
              ? "You have a pending change request. You will be notified once the administrator reviews and approves your updates."
              : "To update your Bio Data, please contact the scholarship administrator or submit a formal change request with supporting reasons."
            }
          </p>
          {!pendingRequest && (
            <button
              id="tour-change-request"
              onClick={() => setIsModalOpen(true)}
              className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
            >
              Request Change
            </button>
          )}
        </div>
      </div>

      <ChangeRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        currentBiodata={biodata}
      />
    </div>
  )
}
