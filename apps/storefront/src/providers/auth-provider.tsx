'use client'

import { validateBoolean } from '@/lib/utils'
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'

interface AuthContextType {
  authenticated: boolean
  userId: string | null
  refreshAuth: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  authenticated: false,
  userId: null,
  refreshAuth: async () => {},
})

export const useAuthContext = () => {
  return useContext(AuthContext)
}

export const AuthProvider = ({
  children,
  initialAuthenticated = false,
}: {
  children: React.ReactNode
  initialAuthenticated?: boolean
}) => {
  const [authenticated, setAuthenticated] = useState<boolean | null>(
    initialAuthenticated
  )
  const [userId, setUserId] = useState<string | null>(null)

  const refreshAuth = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/session', {
        cache: 'no-store',
      })
      const data = await response.json()
      setAuthenticated(!!data.authenticated)
      setUserId(data.userId || null)
    } catch (error) {
      console.error({ error })
      setAuthenticated(false)
      setUserId(null)
    }
  }, [])

  useEffect(() => {
    refreshAuth()
  }, [refreshAuth])

  const value = {
    authenticated: validateBoolean(authenticated, true),
    userId,
    refreshAuth,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
