'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ChevronRight, 
  ChevronLeft, 
  X, 
  Info,
  Sparkles,
  Zap,
  LayoutDashboard,
  ShieldCheck,
  DollarSign,
  TrendingUp
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/lib/utils'

import { useRouter, usePathname } from 'next/navigation'

interface TourStep {
  target: string
  title: string
  content: string
  icon: React.ReactNode
  position: 'top' | 'bottom' | 'left' | 'right' | 'center'
  nextPath?: string // Redirect to this path after this step
  actionLabel?: string // Custom label for the next button
}

interface OnboardingTourProps {
  steps: TourStep[]
  tourKey: string
  onComplete?: () => void
}

export default function OnboardingTour({ steps, tourKey, onComplete }: OnboardingTourProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [isVisible, setIsVisible] = useState(false)
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null)
  const supabase = createClient()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    async function checkTourStatus() {
      // 1. Check if we are continuing a tour from another page
      const continuedStep = localStorage.getItem(`tour_continue_${tourKey}`)
      if (continuedStep !== null) {
        setCurrentStep(parseInt(continuedStep))
        setIsVisible(true)
        localStorage.removeItem(`tour_continue_${tourKey}`)
        return
      }

      // 2. Check DB status
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase
        .from('profiles')
        .select('has_completed_tour')
        .eq('id', user.id)
        .single()

      if (profile && !profile.has_completed_tour) {
        setTimeout(() => setIsVisible(true), 2000)
      }
    }
    checkTourStatus()
  }, [])

  useEffect(() => {
    if (isVisible && steps[currentStep]) {
      const step = steps[currentStep]
      const element = document.querySelector(step.target)
      
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' })
        setTargetRect(element.getBoundingClientRect())
        element.classList.add('ring-4', 'ring-primary-500', 'ring-offset-4', 'transition-all', 'duration-500')
        return () => element.classList.remove('ring-4', 'ring-primary-500', 'ring-offset-4')
      } else {
        setTargetRect(null)
      }
    }
  }, [isVisible, currentStep, steps, pathname])

  const handleNext = async () => {
    const step = steps[currentStep]

    if (step.nextPath) {
      // Prepare to continue tour on next page
      localStorage.setItem(`tour_continue_${tourKey}`, (currentStep + 1).toString())
      router.push(step.nextPath)
      return
    }

    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1)
    } else {
      completeTour()
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1)
    }
  }

  const completeTour = async () => {
    setIsVisible(false)
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase
        .from('profiles')
        .update({ has_completed_tour: true })
        .eq('id', user.id)
    }
    if (onComplete) onComplete()
  }

  if (!isVisible) return null

  const step = steps[currentStep]
  const isLast = currentStep === steps.length - 1

  return (
    <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-primary-950/40 backdrop-blur-[2px] pointer-events-auto"
        onClick={completeTour}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={`${tourKey}-${currentStep}`}
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -20 }}
          className="fixed z-[101] w-[90vw] max-w-sm pointer-events-auto left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2"
        >
          <div className="bg-white dark:bg-primary-900 rounded-[2.5rem] border border-primary-100 dark:border-primary-800 shadow-2xl overflow-hidden">
            <div className="px-8 pt-8 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-800 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-primary-900/20">
                  {step.icon}
                </div>
                <div>
                  <p className="text-[10px] font-black text-primary-400 uppercase tracking-[0.2em] italic">Step {currentStep + 1} of {steps.length}</p>
                </div>
              </div>
              <button 
                onClick={completeTour}
                className="p-2 text-primary-300 hover:text-primary-900 dark:hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="px-8 py-6">
              <h3 className="text-xl font-black text-primary-900 dark:text-white uppercase tracking-tight italic mb-3">
                {step.title}
              </h3>
              <p className="text-sm font-medium text-primary-700/60 dark:text-primary-300/60 leading-relaxed italic">
                {step.content}
              </p>
            </div>

            <div className="px-8 pb-8 flex items-center justify-between">
              <div className="flex gap-1">
                {steps.map((_, i) => (
                  <div 
                    key={i}
                    className={cn(
                      "h-1 rounded-full transition-all duration-300",
                      i === currentStep ? "w-6 bg-primary-800" : "w-2 bg-primary-100 dark:bg-primary-800"
                    )}
                  />
                ))}
              </div>
              
              <div className="flex items-center gap-3">
                {currentStep > 0 && (
                  <button 
                    onClick={handleBack}
                    className="p-3 bg-primary-50 dark:bg-primary-800 text-primary-800 dark:text-primary-100 rounded-2xl hover:bg-primary-100 transition-all"
                  >
                    <ChevronLeft size={20} />
                  </button>
                )}
                <button 
                  onClick={handleNext}
                  className="px-6 py-3 bg-primary-800 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 hover:bg-primary-900 transition-all shadow-lg shadow-primary-900/20 active:scale-95 whitespace-nowrap"
                >
                  {step.actionLabel || (isLast ? 'Finish Guide' : 'Next Step')}
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
