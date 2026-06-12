import { verifyJWT } from '@/lib/jwt'
import {
   BC_COOKIE_NAME,
   clearAuthCookies,
   readBanCheckCookie,
   setBanCheckCookie,
} from '@/lib/auth-utils'
import prisma from '@/lib/prisma'
import { getErrorResponse } from '@/lib/utils'
import { NextRequest, NextResponse } from 'next/server'

export async function middleware(req: NextRequest) {
   if (req.nextUrl.pathname.startsWith('/api/auth')) return NextResponse.next()

   function isTargetingAPI() {
      return req.nextUrl.pathname.startsWith('/api')
   }

   function getToken() {
      let token: string | undefined

      if (req.cookies.has('token')) {
         token = req.cookies.get('token')?.value
      } else if (req.headers.get('Authorization')?.startsWith('Bearer ')) {
         token = req.headers.get('Authorization')?.substring(7)
      }

      return token
   }

   const token = getToken()

   if (!token) {
      if (isTargetingAPI()) return getErrorResponse(401, 'INVALID TOKEN')

      return NextResponse.redirect(new URL('/login', req.url))
   }

   try {
      const { sub, isBanned } = await verifyJWT<{ sub: string; isBanned: boolean }>(token)

      if (isBanned) {
         if (isTargetingAPI()) {
            return getErrorResponse(403, 'ACCOUNT_BANNED')
         }

         const redirect = NextResponse.redirect(new URL(`/login`, req.url))
         clearAuthCookies(redirect)
         return redirect
      }

      const bcCookie = req.cookies.get(BC_COOKIE_NAME)?.value
      let needDbCheck = true
      if (bcCookie) {
         const result = readBanCheckCookie(bcCookie)
         if (!result.valid) {
            needDbCheck = true
         } else if (result.needsDbCheck) {
            needDbCheck = true
         } else {
            needDbCheck = false
         }
      }

      const response = NextResponse.next()

      if (needDbCheck) {
         const dbUser = await prisma.user.findUnique({
            where: { id: sub },
            select: { isBanned: true }
         })

         if (dbUser?.isBanned) {
            if (isTargetingAPI()) {
               return getErrorResponse(403, 'ACCOUNT_BANNED')
            }

            const redirect = NextResponse.redirect(new URL(`/login`, req.url))
            clearAuthCookies(redirect)
            return redirect
         }

         setBanCheckCookie(response, false)
      }

      response.headers.set('X-USER-ID', sub)
      return response
   } catch (error) {
      if (isTargetingAPI()) {
         return getErrorResponse(401, 'UNAUTHORIZED')
      }

      const redirect = NextResponse.redirect(new URL(`/login`, req.url))
      clearAuthCookies(redirect)
      return redirect
   }
}

export const config = {
   matcher: ['/profile/:path*', '/api/:path*'],
}
