'use client'

import { useAuthContext } from '@/providers/auth-provider'

export function useAuthenticated() {
   const { authenticated, userId, refreshAuth } = useAuthContext()
   return { authenticated, userId, refreshAuth }
}
