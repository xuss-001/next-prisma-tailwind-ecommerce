'use client'

import { validateBoolean } from '@/lib/utils'
import React, { createContext, useContext, useEffect, useState } from 'react'

interface AuthContextType {
  authenticated: boolean
}

const AuthContext = createContext<AuthContextType>({
  authenticated: false,
})

export const useAuthContext = () => {
  return useContext(AuthContext)
}

function getCookieValue(name: string): string | null {
  if (typeof document === 'undefined') return null
  const cookies = document.cookie.split(';')
  const cookie = cookies.find((c) => c.trim().startsWith(`${name}=`))
  return cookie ? cookie.split('=')[1] : null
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

  useEffect(() => {
    try {
      const loggedInCookie = getCookieValue('logged-in')
      const isLoggedIn = loggedInCookie === 'true'
      setAuthenticated(isLoggedIn)
    } catch (error) {
      console.error({ error })
      setAuthenticated(false)
    }
  }, [])

  const value = {
    authenticated: validateBoolean(authenticated, true),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
