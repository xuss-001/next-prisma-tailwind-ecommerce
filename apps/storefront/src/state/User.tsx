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
   const { userId } = useAuthenticated()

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
      await fetchUser()
   }, [fetchUser])

   useEffect(() => {
      if (userId) {
         fetchUser()
      } else {
         setUser(null)
         setLoading(false)
      }
   }, [userId, fetchUser])

   return (
      <UserContext.Provider value={{ user, loading, refreshUser }}>
         {children}
      </UserContext.Provider>
   )
}
