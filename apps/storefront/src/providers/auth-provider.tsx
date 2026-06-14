'use client'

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
  initialUserId = null,
}: {
  children: React.ReactNode
  initialAuthenticated?: boolean
  initialUserId?: string | null
}) => {
  const [authenticated, setAuthenticated] = useState<boolean>(
    initialAuthenticated
  )
  const [userId, setUserId] = useState<string | null>(initialUserId)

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
    authenticated,
    userId,
    refreshAuth,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
