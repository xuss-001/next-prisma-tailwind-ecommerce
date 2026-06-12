import { clearAuthCookies } from '@/lib/auth-utils'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(req: NextRequest) {
   const response = NextResponse.redirect(new URL(`/login`, req.url))
   clearAuthCookies(response)
   return response
}
