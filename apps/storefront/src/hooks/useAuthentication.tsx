'use client'

import { useAuthContext } from '@/providers/auth-provider'

export function useAuthenticated() {
   const { authenticated } = useAuthContext()
   return { authenticated }
}
