import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: Do not write any logic between createServerClient and getUser().
  const { data: { user } } = await supabase.auth.getUser()

  // Public routes that don't require auth
  const publicPaths = ['/login', '/auth', '/about', '/apply', '/onboard', '/reset-password', '/', '/onboard/']
  const isPublicPath = publicPaths.some(p => {
    if (p === '/') return request.nextUrl.pathname === '/'
    return request.nextUrl.pathname.startsWith(p)
  })

  if (!user && !isPublicPath) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    const redirectResponse = NextResponse.redirect(url)
    // Copy ALL cookies from supabaseResponse to preserve session tokens
    supabaseResponse.cookies.getAll().forEach(cookie => {
      redirectResponse.cookies.set(cookie.name, cookie.value, { path: '/' })
    })
    return redirectResponse
  }

  // RBAC checks — always enforce for all authenticated requests
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, requires_password_reset')
      .eq('id', user.id)
      .single()

    // Force Password Reset
    if (
      profile?.requires_password_reset &&
      !request.nextUrl.pathname.startsWith('/reset-password') &&
      !request.nextUrl.pathname.startsWith('/auth')
    ) {
      const url = request.nextUrl.clone()
      url.pathname = '/reset-password'
      const redirectResponse = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach(cookie => {
        redirectResponse.cookies.set(cookie.name, cookie.value, { path: '/' })
      })
      return redirectResponse
    }

    // Block non-admins from all admin routes (GET and POST)
    if (request.nextUrl.pathname.startsWith('/admin') && profile?.role !== 'admin') {
      const url = request.nextUrl.clone()
      url.pathname = '/dashboard'
      const redirectResponse = NextResponse.redirect(url)
      supabaseResponse.cookies.getAll().forEach(cookie => {
        redirectResponse.cookies.set(cookie.name, cookie.value, { path: '/' })
      })
      return redirectResponse
    }
  }

  // IMPORTANT: Always return supabaseResponse to preserve session cookies
  return supabaseResponse
}
