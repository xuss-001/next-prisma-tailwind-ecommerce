import { useAuthenticated } from '@/hooks/useAuthentication'
import { isVariableValid } from '@/lib/utils'
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'

const UserContext = createContext({
   user: null,
   loading: true,
   refreshUser: () => {},
})

export const useUserContext = () => {
   return useContext(UserContext)
}

export const UserContextProvider = ({ children }) => {
   const { authenticated, userId, refreshAuth } = useAuthenticated()

   const [user, setUser] = useState(null)
   const [loading, setLoading] = useState(true)

   const fetchUser = useCallback(async () => {
      try {
         setLoading(true)

         const response = await fetch(`/api/profile`, {
            cache: 'no-store',
         })

         if (!response.ok) {
            setUser(null)
            setLoading(false)
            return
         }

         const json = await response.json()

         if (isVariableValid(json)) {
            setUser(json)
         }

         setLoading(false)
      } catch (error) {
         console.error({ error })
         setLoading(false)
      }
   }, [])

   const refreshUser = useCallback(async () => {
      if (!authenticated) return
      await fetchUser()
   }, [authenticated, fetchUser])

   useEffect(() => {
      if (authenticated && userId) {
         fetchUser()
      }
      if (!authenticated) {
         setUser(null)
         setLoading(false)
      }
   }, [authenticated, userId, fetchUser])

   return (
      <UserContext.Provider value={{ user, loading, refreshUser }}>
         {children}
      </UserContext.Provider>
   )
}
