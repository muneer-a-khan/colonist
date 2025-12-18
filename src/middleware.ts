import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - game-test (for testing)
     */
    '/((?!_next/static|_next/image|favicon.ico|game-test|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

