import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl

  // Skip Next.js internal RSC navigation requests entirely.
  // Next.js sends these headers on client-side page transitions.
  const isRsc = request.headers.has('rsc')
    || request.headers.has('next-router-state-tree')
    || request.headers.has('next-router-prefetch')
    || searchParams.has('_rsc')

  if (isRsc) {
    return NextResponse.next({ request })
  }

  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
