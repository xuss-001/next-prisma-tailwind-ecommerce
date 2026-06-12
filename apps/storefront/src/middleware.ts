import { verifyJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { getErrorResponse } from '@/lib/utils'
import { NextRequest, NextResponse } from 'next/server'

const BAN_CHECK_INTERVAL_SEC = 60
const BC_COOKIE = 'bc'

function clearAuthCookies(redirect: NextResponse) {
   redirect.cookies.delete('token')
   redirect.cookies.delete('logged-in')
   redirect.cookies.delete(BC_COOKIE)
}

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

      let needDbCheck = true
      const bcCookie = req.cookies.get(BC_COOKIE)?.value
      if (bcCookie) {
         try {
            const { t, b } = JSON.parse(Buffer.from(bcCookie, 'base64').toString())
            if (!b && Date.now() - t < BAN_CHECK_INTERVAL_SEC * 1000) {
               needDbCheck = false
            }
         } catch {
            needDbCheck = true
         }
      }

      let response = NextResponse.next()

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

         const bcPayload = Buffer.from(
            JSON.stringify({ t: Date.now(), b: false })
         ).toString('base64')
         response.cookies.set({
            name: BC_COOKIE,
            value: bcPayload,
            httpOnly: true,
            path: '/',
            secure: process.env.NODE_ENV !== 'development',
            maxAge: BAN_CHECK_INTERVAL_SEC,
         })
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
