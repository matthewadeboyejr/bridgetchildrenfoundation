'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Navbar } from '@/components/landing/Navbar'
import { Footer } from '@/components/landing/Footer'
import {
  User,
  Phone,
  School,
  MapPin,
  Upload,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
  FileText,
  X
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { getCandidateByToken, submitCandidateDetails } from '@/app/actions/onboard'

export default function OnboardCandidatePage() {
  const params = useParams()
  const token = params.token as string

  const [loading, setLoading] = useState(true)
  const [candidate, setCandidate] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Form Data
  const [formData, setFormData] = useState({
    full_name: '',
    contact_number: '',
    gender: '',
    dob: '',
    home_town: '',
    state: '',
    lga: '',
    parent_guardian_name: '',
    parent_guardian_phone: '',
    guardian_relationship: '',
    permanent_address: '',
    school_name: '',
    school_address: '',
    school_contact_number: '',
    school_type: '',
    current_class: ''
  })

  // File Upload State
  const [files, setFiles] = useState<File[]>([])
  const [uploadProgress, setUploadProgress] = useState(0)

  const supabase = createClient()

  const secondaryClasses = ['JSS 1', 'JSS 2', 'JSS 3', 'SS 1', 'SS 2', 'SS 3']
  const universityClasses = ['100 Level', '200 Level', '300 Level', '400 Level', '500 Level', '600 Level']
  const availableClasses = formData.school_type === 'University' ? universityClasses : formData.school_type === 'Secondary' ? secondaryClasses : []

  useEffect(() => {
    const fetchCandidate = async () => {
      if (!token) {
        setError('Invalid invitation link.')
        setLoading(false)
        return
      }

      const { success, data, error: fetchError } = await getCandidateByToken(token)

      if (!success || !data) {
        setError(fetchError || 'We could not find an invitation matching this link.')
      } else {
        setCandidate(data)
        // Pre-fill if admin provided email, phone or name
        setFormData(prev => ({
          ...prev,
          full_name: data.full_name || '',
          contact_number: data.contact_number || '',
        }))
      }
      setLoading(false)
    }

    fetchCandidate()
  }, [token])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files)

      // Validation: Max 5 files, PDF/JPEG only, Max 5MB each
      const validFiles = selectedFiles.filter(file => {
        const isTypeValid = ['application/pdf', 'image/jpeg', 'image/jpg'].includes(file.type)
        const isSizeValid = file.size <= 5 * 1024 * 1024 // 5MB
        return isTypeValid && isSizeValid
      })

      if (validFiles.length !== selectedFiles.length) {
        alert('Some files were ignored. Please ensure files are PDF or JPEG and under 5MB.')
      }

      setFiles(prev => [...prev, ...validFiles].slice(0, 5)) // Max 5 files
    }
  }

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)

    try {
      let uploadedUrls: string[] = []

      // 1. Upload Files
      if (files.length > 0) {
        for (let i = 0; i < files.length; i++) {
          const file = files[i]
          const fileExt = file.name.split('.').pop()
          const fileName = `${candidate.id}/${Date.now()}-${i}.${fileExt}`

          const { data: uploadData, error: uploadError } = await supabase.storage
            .from('candidate_documents')
            .upload(fileName, file, { cacheControl: '3600', upsert: false })

          if (uploadError) throw new Error('File upload failed: ' + uploadError.message)

          if (uploadData) {
            uploadedUrls.push(uploadData.path)
          }

          setUploadProgress(Math.round(((i + 1) / files.length) * 100))
        }
      }

      // 2. Update Database Record using Secure Server Action
      const { success, error: updateError } = await submitCandidateDetails(token, formData, uploadedUrls)

      if (!success) throw new Error(updateError || 'Failed to submit profile.')

      setIsSuccess(true)
    } catch (err: any) {
      setError(err.message || 'Something went wrong while submitting your profile. Please try again.')
    } finally {
      setIsSubmitting(false)
      setUploadProgress(0)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    setFormData(prev => {
      const newData = { ...prev, [name]: value };

      // Reset current_class if school_type changes so they don't submit an invalid combination
      if (name === 'school_type') {
        newData.current_class = '';
      }

      return newData;
    })
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-white  flex flex-col items-center justify-center pt-32 pb-24">
        <Loader2 size={48} className="text-primary-500 animate-spin mb-4" />
        <p className="text-primary-800 font-bold uppercase tracking-widest text-sm animate-pulse">Verifying Invitation...</p>
      </main>
    )
  }

  if (error && !isSuccess) {
    return (
      <main className="min-h-screen bg-white  pt-32 pb-24">
        <Navbar />
        <div className="container mx-auto px-6 max-w-2xl mt-20">
          <div className="bg-red-50  rounded-[3rem] p-16 text-center border border-red-100  shadow-2xl">
            <AlertCircle size={64} className="text-red-500 mx-auto mb-6" />
            <h1 className="text-3xl font-black text-red-900  uppercase tracking-tighter mb-4">Access Denied</h1>
            <p className="text-red-800/70 font-medium mb-8">{error}</p>
            <Link href="/" className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-primary-800 hover:text-primary-500 transition-all">
              Return Home <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-white  pt-32 pb-24">
      <Navbar />

      <div className="container mx-auto px-6 max-w-4xl mb-20">
        <div className="text-center mb-16">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="text-[11px] font-black uppercase tracking-[0.4em] text-primary-400 mb-6 block">Candidate Portal</span>
            <h1 className="text-4xl md:text-6xl font-bold text-primary-900  mb-6 uppercase tracking-tighter italic leading-none">
              Scholarship <span className="text-primary-500 not-italic font-black">Onboarding.</span>
            </h1>
            <p className="text-primary-700/60  font-medium max-w-xl mx-auto italic">
              Please complete your profile below. All information provided must be accurate. Ensure you upload clear copies of your recent academic results.
            </p>
          </motion.div>
        </div>

        <section className="relative">
          <AnimatePresence mode="wait">
            {!isSuccess ? (
              <motion.div
                key="form"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-primary-50  rounded-[2rem] sm:rounded-[3rem] md:rounded-[4rem] p-6 sm:p-10 md:p-16 border border-primary-100  overflow-hidden relative"
              >
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary-100  rounded-full blur-3xl -mr-32 -mt-32" />

                <form onSubmit={handleSubmit} className="relative z-10 space-y-12">

                  {/* Section: Personal Info */}
                  <div className="space-y-6">
                    <h3 className="font-black uppercase tracking-widest text-primary-400 text-xs border-b border-primary-200  pb-2 flex items-center gap-2">
                      <User size={16} /> Personal & Family Details
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Student Full Name</label>
                        <input required type="text" name="full_name" value={formData.full_name} onChange={handleChange} placeholder="e.g. John Doe" className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Student Contact Number</label>
                        <input required type="tel" name="contact_number" value={formData.contact_number} onChange={handleChange} placeholder="+234 ..." className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Parent / Guardian Name</label>
                        <input required type="text" name="parent_guardian_name" value={formData.parent_guardian_name} onChange={handleChange} placeholder="e.g. Jane Doe" className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Parent / Guardian Phone</label>
                        <input required type="tel" name="parent_guardian_phone" value={formData.parent_guardian_phone} onChange={handleChange} placeholder="+234 ..." className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Gender Identity</label>
                        <select required name="gender" value={formData.gender} onChange={handleChange} className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all appearance-none">
                          <option value="">Select Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Date of Birth</label>
                        <input required type="date" name="dob" value={formData.dob} onChange={handleChange} className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Guardian Relationship</label>
                        <select required name="guardian_relationship" value={formData.guardian_relationship} onChange={handleChange} className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all appearance-none">
                          <option value="">Select Relationship</option>
                          <option value="Father">Father</option>
                          <option value="Mother">Mother</option>
                          <option value="Brother">Brother</option>
                          <option value="Sister">Sister</option>
                          <option value="Uncle">Uncle</option>
                          <option value="Aunt">Aunt</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Permanent Address</label>
                        <input required type="text" name="permanent_address" value={formData.permanent_address} onChange={handleChange} placeholder="Full residential address" className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                    </div>
                  </div>

                  {/* Section: Academic Info */}
                  <div className="space-y-6">
                    <h3 className="font-black uppercase tracking-widest text-primary-400 text-xs border-b border-primary-200  pb-2 flex items-center gap-2">
                      <School size={16} /> Academic Profile
                    </h3>
                    <div className="bg-primary-50/50 p-4 rounded-xl border border-primary-100/50 mb-6">
                      <p className="text-xs font-bold text-primary-800 flex items-center gap-2"><AlertCircle size={14} /> Institution Verification</p>
                      <p className="text-[10px] font-medium text-primary-700/80 mt-1 uppercase tracking-wide">Must be enrolled in a government-owned institution for scholarship eligibility.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">School Name (Government Owned)</label>
                        <input required type="text" name="school_name" value={formData.school_name} onChange={handleChange} placeholder="e.g. Government Secondary School, Garki" className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">School Address</label>
                        <input required type="text" name="school_address" value={formData.school_address} onChange={handleChange} placeholder="School's physical address" className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                      <div className="space-y-2 md:col-span-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2 mb-2 block">School Type</label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <label className={`cursor-pointer border ${formData.school_type === 'Secondary' ? 'border-primary-600 bg-primary-50 text-primary-900' : 'border-primary-100 bg-white text-primary-500'} rounded-2xl py-4 px-4 sm:px-6 flex items-center justify-center gap-3 transition-all`}>
                            <input type="radio" name="school_type" value="Secondary" onChange={handleChange} checked={formData.school_type === 'Secondary'} className="hidden" />
                            <span className="font-bold text-sm uppercase tracking-widest">Secondary</span>
                          </label>
                          <label className={`cursor-pointer border ${formData.school_type === 'University' ? 'border-primary-600 bg-primary-50 text-primary-900' : 'border-primary-100 bg-white text-primary-500'} rounded-2xl py-4 px-4 sm:px-6 flex items-center justify-center gap-3 transition-all`}>
                            <input type="radio" name="school_type" value="University" onChange={handleChange} checked={formData.school_type === 'University'} className="hidden" />
                            <span className="font-bold text-sm uppercase tracking-widest">University</span>
                          </label>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">School Contact Number (Optional)</label>
                        <input type="tel" name="school_contact_number" value={formData.school_contact_number} onChange={handleChange} placeholder="Admin/Principal contact" className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50  ml-2">Current Class/Level</label>
                        <select required name="current_class" value={formData.current_class} onChange={handleChange} disabled={!formData.school_type} className="w-full bg-white  border border-primary-100  rounded-2xl py-4 px-6 focus:ring-2 focus:ring-primary-800 outline-none text-sm transition-all appearance-none disabled:opacity-50">
                          <option value="">{formData.school_type ? 'Select Level' : 'Select School Type First'}</option>
                          {availableClasses.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section: Document Upload */}
                  <div className="space-y-6">
                    <h3 className="font-black uppercase tracking-widest text-primary-400 text-xs border-b border-primary-200  pb-2 flex items-center gap-2">
                      <FileText size={16} /> Document Upload
                    </h3>

                    <div className="bg-white  border-2 border-dashed border-primary-200  rounded-[2rem] p-10 text-center hover:border-primary-500 hover:bg-primary-50 transition-all relative">
                      <input
                        type="file"
                        multiple
                        accept="application/pdf, image/jpeg, image/jpg"
                        onChange={handleFileChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                      <Upload size={40} className="mx-auto text-primary-300 mb-4" />
                      <p className="font-bold text-primary-900  mb-1">Click or drag files to upload</p>
                      <p className="text-xs text-primary-500 font-medium">Upload your admission letter and government ID (PDF or JPEG, max 5MB)</p>
                    </div>

                    {files.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-4">
                        {files.map((file, idx) => (
                          <div key={idx} className="bg-white p-3 rounded-xl border border-primary-100 flex items-center justify-between gap-2 group relative overflow-hidden">
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-primary-900 truncate">{file.name}</p>
                              <p className="text-[9px] font-black uppercase text-primary-400">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Remove ${file.name}`}
                              onClick={() => removeFile(idx)}
                              className="text-red-500 hover:text-red-600 bg-red-50 p-1.5 rounded-lg opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {error && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex items-center gap-3 p-5 bg-red-50 text-red-600 rounded-2xl border border-red-100 text-xs font-bold">
                      <AlertCircle size={18} /> {error}
                    </motion.div>
                  )}

                  <div className="pt-6">
                    <button
                      type="submit"
                      disabled={isSubmitting || files.length === 0}
                      className="w-full py-5 bg-primary-800 hover:bg-primary-900 disabled:opacity-50 text-white font-black uppercase tracking-widest text-xs rounded-2xl transition-all shadow-2xl flex items-center justify-center gap-3 relative overflow-hidden"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={18} className="animate-spin relative z-10" />
                          <span className="relative z-10">Uploading & Submitting... {uploadProgress > 0 && `${uploadProgress}%`}</span>
                          {/* Progress bar background */}
                          <div className="absolute left-0 top-0 bottom-0 bg-primary-600 transition-all duration-300" style={{ width: `${uploadProgress}%` }} />
                        </>
                      ) : (
                        <>Complete Onboarding <ArrowRight size={18} /></>
                      )}
                    </button>
                    {files.length === 0 && !isSubmitting && (
                      <p className="text-center text-[10px] text-red-500 font-bold uppercase tracking-widest mt-4">At least one document upload is required.</p>
                    )}
                  </div>
                </form>
              </motion.div>
            ) : (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-emerald-50  rounded-[4rem] p-10 md:p-16 text-center border border-emerald-200  shadow-2xl max-w-2xl mx-auto"
              >
                <div className="bg-white w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-8 shadow-lg border-4 border-emerald-100">
                  <CheckCircle2 size={40} className="text-emerald-600" />
                </div>

                <h2 className="text-3xl font-black text-emerald-900 mb-6 uppercase tracking-tighter">
                  Submission Received
                </h2>

                <div className="bg-white/60 rounded-3xl p-6 md:p-8 mb-10 border border-emerald-100 shadow-inner space-y-4 text-left">
                  <p className="text-emerald-900 font-medium">
                    Thank you, <strong>{formData.full_name}</strong>. Your profile and documents have been securely uploaded to our system.
                  </p>

                  <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
                    <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={20} />
                    <div className="space-y-2">
                      <p className="text-sm font-bold text-amber-900 uppercase tracking-wide">Important Notice</p>
                      <p className="text-sm text-amber-800/90 leading-relaxed">
                        You will be contacted via email once your application has been reviewed and a decision has been made. <strong>Please do not attempt to submit your profile again</strong> unless explicitly asked to do so by the Bridget Foundation.
                      </p>
                    </div>
                  </div>
                </div>

                <Link
                  href="/"
                  className="w-full inline-flex justify-center items-center gap-3 py-5 bg-emerald-700 hover:bg-emerald-800 text-white font-black uppercase tracking-widest text-sm rounded-2xl transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1"
                >
                  <CheckCircle2 size={20} />
                  I Understand
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
      <Footer />
    </main>
  )
}
