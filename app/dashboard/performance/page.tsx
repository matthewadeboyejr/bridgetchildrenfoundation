'use client'

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Zap,
  Plus,
  Trash2,
  CheckCircle2,
  Loader2,
  GraduationCap,
  BookOpen,
  TrendingUp,
  FileText,
  Eye,
  ShieldCheck
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'
import OnboardingTour from '@/components/shared/OnboardingTour'
import { studentMasterTour } from '@/constants/platformTours'

export default function PerformancePage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [records, setRecords] = useState<any[]>([])
  const [profile, setProfile] = useState<any>(null)
  const [message, setMessage] = useState({ type: '', text: '' })

  // New Record State
  const [isAdding, setIsAdding] = useState(false)
  const [newRecord, setNewRecord] = useState({
    level: '',
    term_semester: '',
    session: '2023/2024',
    gpa: '',
    courses: [] as { code: string, title: string, grade: string }[]
  })
  const [documentFiles, setDocumentFiles] = useState<File[]>([])

  const supabase = createClient()

  useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // Fetch Profile & Biodata for school_type
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      const { data: biodataData } = await supabase
        .from('student_biodata')
        .select('*')
        .eq('user_id', user.id)
        .single()

      const mergedProfile = { ...profileData, ...biodataData }
      setProfile(mergedProfile)

      // Default level from profile
      setNewRecord(prev => ({
        ...prev,
        level: mergedProfile.current_class || '',
        term_semester: mergedProfile.school_type === 'University' ? 'Semester 1' : 'Term 1'
      }))

      const { data: recordData } = await supabase
        .from('performance_records')
        .select('*')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })

      if (recordData) setRecords(recordData)
      setLoading(false)
    }
    fetchData()
  }, [])

  const handleSaveRecord = async () => {
    if (!newRecord.gpa || documentFiles.length === 0) {
      setMessage({ type: 'error', text: 'Please provide your GPA/Average and upload at least one document.' })
      return
    }

    setSaving(true)
    setMessage({ type: '', text: '' })

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Authentication required')

      // Upload all documents and collect their public URLs
      const publicUrls: string[] = []
      for (const file of documentFiles) {
        const fileExt = file.name.split('.').pop()
        const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).slice(2)}.${fileExt}`

        const { error: uploadError } = await supabase.storage
          .from('performance_documents')
          .upload(fileName, file)

        if (uploadError) throw uploadError

        const { data: { publicUrl } } = supabase.storage
          .from('performance_documents')
          .getPublicUrl(fileName)

        publicUrls.push(publicUrl)
      }

      // Save Record
      const { data, error } = await supabase
        .from('performance_records')
        .insert({
          student_id: user.id,
          level: newRecord.level,
          term: newRecord.term_semester,
          session: newRecord.session,
          gpa: parseFloat(newRecord.gpa),
          documents_url: publicUrls,
          courses: newRecord.courses,
          status: 'pending'
        })
        .select()
        .single()

      if (error) throw error

      // Update Profile Status
      await supabase
        .from('profiles')
        .update({ performance_status: 'submitted', is_performance_requested: false })
        .eq('id', user.id)

      setMessage({ type: 'success', text: 'Performance record submitted for review!' })
      setRecords([data, ...records])
      setIsAdding(false)
      setDocumentFiles([])
      setNewRecord(prev => ({ ...prev, gpa: '', courses: [] }))
      setProfile((prev: any) => ({ ...prev, performance_status: 'submitted', is_performance_requested: false }))

    } catch (err: any) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="p-20 flex flex-col items-center justify-center gap-4">
      <div className="w-10 h-10 border-4 border-primary-100 border-t-primary-800 rounded-full animate-spin" />
      <p className="text-[10px] font-black text-primary-700/40 uppercase tracking-widest italic">Syncing Performance Data...</p>
    </div>
  )

  const isUniversity = profile?.school_type === 'University'

  return (
    <div className="max-w-6xl mx-auto space-y-10 pb-20">
      <OnboardingTour steps={studentMasterTour} tourKey="student-tour" />
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-primary-900 dark:text-white mb-2 uppercase tracking-tighter italic">Performance Portal</h1>
          <p className="text-primary-700/60 dark:text-primary-300/60 font-medium">Submit your academic results for review and stipend eligibility.</p>
        </div>
        <button
          id="tour-upload-results"
          onClick={() => setIsAdding(!isAdding)}
          className={cn(
            "flex items-center gap-2 px-8 py-4 rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl active:scale-95",
            isAdding ? "bg-primary-100 text-primary-800" : "bg-primary-800 text-white shadow-primary-900/40"
          )}
        >
          {isAdding ? <Plus className="rotate-45" size={18} /> : <Plus size={18} />}
          {isAdding ? 'Cancel' : 'New Submission'}
        </button>
      </div>

      {/* Admin Request Banner */}
      {profile?.is_performance_requested && (
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="p-6 rounded-[2rem] bg-amber-50 border-2 border-dashed border-amber-200 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-amber-800">
            <Zap size={24} className="animate-pulse" />
            <div>
              <p className="text-xs font-black uppercase tracking-widest italic">Action Required</p>
              <p className="text-sm font-bold opacity-80">An administrator has requested your latest academic report. Please submit it below.</p>
            </div>
          </div>
        </motion.div>
      )}

      <AnimatePresence>
        {message.text && (
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className={cn("p-5 rounded-2xl flex items-center gap-3 font-bold text-sm shadow-xl border", message.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600')}>
            <CheckCircle2 size={20} />
            {message.text}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isAdding && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 p-8 md:p-12 shadow-xl space-y-10">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Academic Level</label>
                  <input type="text" value={newRecord.level} onChange={(e) => setNewRecord({ ...newRecord, level: e.target.value })} className="w-full px-5 py-3.5 bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl outline-none font-bold text-sm focus:ring-2 focus:ring-primary-800 transition-all" placeholder="e.g. 200L or SS2" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">{isUniversity ? 'Semester' : 'Term'}</label>
                  <select value={newRecord.term_semester} onChange={(e) => setNewRecord({ ...newRecord, term_semester: e.target.value })} className="w-full px-5 py-3.5 bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl outline-none font-bold text-sm appearance-none">
                    {isUniversity ? (
                      <>
                        <option value="Semester 1">Semester 1</option>
                        <option value="Semester 2">Semester 2</option>
                      </>
                    ) : (
                      <>
                        <option value="Term 1">Term 1</option>
                        <option value="Term 2">Term 2</option>
                        <option value="Term 3">Term 3</option>
                      </>
                    )}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Academic Session</label>
                  <input type="text" value={newRecord.session} onChange={(e) => setNewRecord({ ...newRecord, session: e.target.value })} className="w-full px-5 py-3.5 bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl outline-none font-bold text-sm" placeholder="2023/2024" />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-primary-700/50 ml-1">Result (GPA / Average %)</label>
                  <input type="number" step="0.01" value={newRecord.gpa} onChange={(e) => setNewRecord({ ...newRecord, gpa: e.target.value })} className="w-full px-5 py-3.5 bg-primary-50 dark:bg-primary-950/50 border border-primary-100 dark:border-primary-800 rounded-2xl outline-none font-black italic text-sm text-primary-800 placeholder:font-bold" placeholder="3.85 or 75" />
                </div>
              </div>

              {/* Course Logging Section */}
              <div className="space-y-6 pt-4 border-t border-primary-50 dark:border-primary-900/50">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-black text-primary-900 dark:text-white uppercase tracking-widest flex items-center gap-2">
                      <BookOpen size={14} className="text-primary-500" />
                      Detailed Course Results (Optional)
                    </h4>
                    <p className="text-[10px] text-primary-700/60 dark:text-primary-300/60 mt-1">Break down your results by course if available on your document.</p>
                  </div>
                  <button
                    onClick={() => setNewRecord(prev => ({
                      ...prev,
                      courses: [...prev.courses, { code: '', title: '', grade: '' }]
                    }))}
                    className="p-2 bg-primary-100 dark:bg-primary-800 text-primary-800 dark:text-primary-100 rounded-xl hover:bg-primary-800 hover:text-white transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest"
                  >
                    <Plus size={14} /> Add Course
                  </button>
                </div>

                {newRecord.courses.length > 0 && (
                  <div className="space-y-3">
                    {newRecord.courses.map((course, idx) => (
                      <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center animate-in fade-in slide-in-from-top-1 duration-200">
                        <div className="md:col-span-3">
                          <input
                            type="text"
                            value={course.code}
                            onChange={(e) => {
                              const newCourses = [...newRecord.courses];
                              newCourses[idx].code = e.target.value.toUpperCase();
                              setNewRecord({ ...newRecord, courses: newCourses });
                            }}
                            placeholder="Code (e.g. MTH101)"
                            className="w-full px-4 py-3 bg-white dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 rounded-xl outline-none font-bold text-xs"
                          />
                        </div>
                        <div className="md:col-span-6">
                          <input
                            type="text"
                            value={course.title}
                            onChange={(e) => {
                              const newCourses = [...newRecord.courses];
                              newCourses[idx].title = e.target.value;
                              setNewRecord({ ...newRecord, courses: newCourses });
                            }}
                            placeholder="Course Title"
                            className="w-full px-4 py-3 bg-white dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 rounded-xl outline-none font-bold text-xs"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <input
                            type="text"
                            value={course.grade}
                            onChange={(e) => {
                              const newCourses = [...newRecord.courses];
                              newCourses[idx].grade = e.target.value.toUpperCase();
                              setNewRecord({ ...newRecord, courses: newCourses });
                            }}
                            placeholder="Grade"
                            className="w-full px-4 py-3 bg-white dark:bg-primary-900/30 border border-primary-100 dark:border-primary-800 rounded-xl outline-none font-black text-xs text-center"
                          />
                        </div>
                        <div className="md:col-span-1 flex justify-center">
                          <button
                            onClick={() => {
                              const newCourses = newRecord.courses.filter((_, i) => i !== idx);
                              setNewRecord({ ...newRecord, courses: newCourses });
                            }}
                            className="p-2.5 text-red-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-10 rounded-[2rem] bg-primary-50/50 dark:bg-primary-950/50 border-2 border-dashed border-primary-200 dark:border-primary-800 text-center space-y-4 group hover:border-primary-400 transition-all cursor-pointer relative">
                <div className="w-16 h-16 rounded-[1.5rem] bg-white dark:bg-primary-800 flex items-center justify-center text-primary-400 mx-auto shadow-sm group-hover:scale-110 transition-transform pointer-events-none">
                  <FileText size={32} />
                </div>
                <div className="pointer-events-none">
                  <h4 className="text-sm font-black text-primary-900 dark:text-white uppercase tracking-tight italic">Upload Supporting Documents</h4>
                  <p className="text-xs text-primary-700/60 dark:text-primary-300/60 mt-1 font-medium">Attach one or more result sheets, transcripts, or report cards (PDF/JPEG).</p>
                </div>

                {documentFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 justify-center relative z-20">
                    {documentFiles.map((f, i) => (
                      <div key={i} className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-100 text-[10px] font-black uppercase tracking-widest group/file">
                        <CheckCircle2 size={14} />
                        <span className="max-w-[150px] truncate">{f.name}</span>
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDocumentFiles(prev => prev.filter((_, idx) => idx !== i));
                          }}
                          className="hover:text-red-500 transition-colors relative z-30"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <input
                  type="file"
                  id="transcript-upload"
                  accept=".pdf,image/*"
                  multiple
                  onChange={(e) => {
                    const newFiles = Array.from(e.target.files || []);
                    setDocumentFiles(prev => {
                      const existingNames = new Set(prev.map(f => f.name));
                      const filteredNew = newFiles.filter(f => !existingNames.has(f.name));
                      return [...prev, ...filteredNew];
                    });
                    // Reset input so same file can be picked again if removed
                    e.target.value = '';
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer z-10"
                />
              </div>

              <div className="flex justify-end pt-4">
                <button onClick={handleSaveRecord} disabled={saving} className="px-10 py-5 bg-primary-800 hover:bg-primary-900 text-white rounded-[2rem] font-black uppercase tracking-widest flex items-center gap-3 shadow-2xl shadow-primary-900/40 transition-all active:scale-95">
                  {saving ? <Loader2 size={20} className="animate-spin" /> : <ShieldCheck size={20} />}
                  Submit for Approval
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History List */}
      <div id="tour-academic-history" className="space-y-6">
        <div className="flex items-center gap-3 border-b border-primary-50 dark:border-primary-800 pb-4">
          <GraduationCap className="text-primary-800" size={24} />
          <h3 className="text-lg font-black text-primary-900 dark:text-white uppercase tracking-tight italic">Submission History</h3>
        </div>

        {records.length === 0 ? (
          <div className="p-20 text-center bg-white dark:bg-primary-900/10 rounded-[3rem] border border-primary-100 dark:border-primary-800 space-y-4">
            <div className="w-16 h-16 bg-primary-50 dark:bg-primary-900 rounded-3xl flex items-center justify-center mx-auto text-primary-200">
              <TrendingUp size={32} />
            </div>
            <p className="font-black text-primary-700/30 uppercase tracking-[0.2em] text-xs">No records found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {records.map((record) => (
              <div key={record.id} className="bg-white dark:bg-primary-900/20 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 p-8 flex flex-col md:flex-row md:items-center justify-between gap-8 group hover:shadow-xl hover:border-primary-300 transition-all">
                <div className="flex items-center gap-8">
                  <div className="w-20 h-20 rounded-[2rem] bg-primary-800 text-white flex flex-col items-center justify-center shadow-lg shadow-primary-900/20">
                    <span className="text-[10px] font-black uppercase tracking-tighter opacity-50">{record.level}</span>
                    <span className="text-2xl font-black italic">{record.gpa}</span>
                  </div>
                  <div>
                    <h4 className="text-lg font-black text-primary-900 dark:text-white uppercase tracking-tight italic">
                      {record.term} <span className="mx-2 opacity-20">•</span> {record.session}
                    </h4>
                    <p className="text-[10px] font-black text-primary-400 uppercase tracking-widest mt-1">Submitted on {new Date(record.created_at).toLocaleDateString()}</p>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  <div className="flex flex-col items-end">
                    <span className={cn(
                      "px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border",
                      record.status === 'verified' ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                        record.status === 'rejected' ? "bg-red-50 text-red-600 border-red-100" :
                          "bg-amber-50 text-amber-600 border-amber-100"
                    )}>
                      {record.status || 'Pending'}
                    </span>
                  </div>
                  {record.documents_url?.[0] && (
                    <a href={record.documents_url[0]} target="_blank" rel="noopener noreferrer" className="p-4 bg-primary-50 dark:bg-primary-800 rounded-2xl text-primary-800 dark:text-primary-300 hover:bg-primary-800 hover:text-white transition-all shadow-sm flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                      <Eye size={18} />
                      View
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
