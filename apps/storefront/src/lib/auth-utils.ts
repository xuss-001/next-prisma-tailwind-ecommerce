import { NextResponse } from 'next/server'

export const BC_COOKIE_NAME = 'bc'

export const DEFAULT_BAN_CHECK_INTERVAL_SEC = 60

export interface CookieOptions {
   httpOnly: boolean
   path: string
   secure: boolean
   maxAge: number
}

export interface BanCheckCookiePayload {
   t: number
   b: boolean
}

export function getBanCheckIntervalSec(): number {
   const raw = process.env.STOREFRONT_BAN_CHECK_INTERVAL_SEC
   if (!raw) return DEFAULT_BAN_CHECK_INTERVAL_SEC
   const parsed = parseInt(raw, 10)
   return isNaN(parsed) || parsed < 0 ? DEFAULT_BAN_CHECK_INTERVAL_SEC : parsed
}

export function encodeBanCheckCookie(payload: BanCheckCookiePayload): string {
   return Buffer.from(JSON.stringify(payload)).toString('base64')
}

export function decodeBanCheckCookie(encoded: string): BanCheckCookiePayload | null {
   try {
      const parsed = JSON.parse(Buffer.from(encoded, 'base64').toString())
      return typeof parsed.t === 'number' && typeof parsed.b === 'boolean' ? parsed : null
   } catch {
      return null
   }
}

export function getBaseCookieOptions(maxAgeSec: number): CookieOptions {
   return {
      httpOnly: true,
      path: '/',
      secure: process.env.NODE_ENV !== 'development',
      maxAge: maxAgeSec,
   }
}

export function setBanCheckCookie(response: NextResponse, isBanned: boolean) {
   const intervalSec = getBanCheckIntervalSec()
   const value = encodeBanCheckCookie({ t: Date.now(), b: isBanned })
   response.cookies.set({
      name: BC_COOKIE_NAME,
      value,
      ...getBaseCookieOptions(intervalSec),
   })
}

export function readBanCheckCookie(cookieValue: string): { valid: boolean; needsDbCheck: boolean } {
   const payload = decodeBanCheckCookie(cookieValue)
   if (!payload) return { valid: false, needsDbCheck: true }
   if (payload.b) return { valid: true, needsDbCheck: false }
   const intervalMs = getBanCheckIntervalSec() * 1000
   return { valid: true, needsDbCheck: Date.now() - payload.t >= intervalMs }
}

export function clearAuthCookies(response: NextResponse) {
   response.cookies.delete('token')
   response.cookies.delete('logged-in')
   response.cookies.delete(BC_COOKIE_NAME)
}
