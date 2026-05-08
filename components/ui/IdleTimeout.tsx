'use client'

import { useEffect, useRef, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'

const TIMEOUT_MS = 10 * 60 * 1000 // 10 minutes

export function IdleTimeout() {
  const router = useRouter()
  const routerRef = useRef(router)
  routerRef.current = router

  // Memoize to prevent re-creating on every render/navigation
  const supabase = useMemo(() => createClient(), [])
  const lastActivity = useRef<number>(Date.now())

  useEffect(() => {
    const updateActivity = () => {
      lastActivity.current = Date.now()
    }

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart']
    events.forEach(event => {
      window.addEventListener(event, updateActivity, { passive: true })
    })

    const interval = setInterval(async () => {
      const isIdle = Date.now() - lastActivity.current > TIMEOUT_MS
      if (isIdle) {
        const { data: { session } } = await supabase.auth.getSession()
        if (session) {
          await supabase.auth.signOut()
          routerRef.current.push('/login?message=Your session has expired due to inactivity.')
        }
      }
    }, 30000)

    return () => {
      events.forEach(event => {
        window.removeEventListener(event, updateActivity)
      })
      clearInterval(interval)
    }
  }, [supabase]) // supabase is memoized — this now only runs once on mount

  return null
}

