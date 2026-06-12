import { useAuthenticated } from '@/hooks/useAuthentication'
import { isVariableValid, validateBoolean } from '@/lib/utils'
import React, { createContext, useContext, useEffect, useState } from 'react'

const UserContext = createContext({
   user: null,
   loading: true,
   refreshUser: () => {},
})

export const useUserContext = () => {
   return useContext(UserContext)
}

export const UserContextProvider = ({ children }) => {
   const { authenticated } = useAuthenticated()

   const [user, setUser] = useState(null)
   const [loading, setLoading] = useState(true)

   const handleBannedUser = () => {
      document.cookie = 'token=; path=/; max-age=0'
      document.cookie = 'logged-in=; path=/; max-age=0'
      setUser(null)
      setLoading(false)
      window.location.href = '/login'
   }

   const refreshUser = async () => {
      try {
         if (authenticated) {
            setLoading(true)

            const response = await fetch(`/api/profile`, {
               cache: 'no-store',
            })

            if (response.status === 403) {
               handleBannedUser()
               return
            }

            const json = await response.json()

            if (isVariableValid(json)) {
               if (json.isBanned) {
                  handleBannedUser()
                  return
               }
               setUser(json)
               setLoading(false)
            }

            setLoading(false)
         }
      } catch (error) {
         console.error({ error })
      }
   }

   useEffect(() => {
      try {
         async function fetchData() {
            const response = await fetch(`/api/profile`, {
               cache: 'no-store',
            })

            if (response.status === 403) {
               handleBannedUser()
               return
            }

            const json = await response.json()

            if (isVariableValid(json)) {
               if (json.isBanned) {
                  handleBannedUser()
                  return
               }
               setUser(json)
               setLoading(false)
            }
         }

         if (authenticated) fetchData()
         if (!authenticated) setLoading(false)
      } catch (error) {
         console.error({ error })
      }
   }, [authenticated])

   return (
      <UserContext.Provider value={{ user, loading, refreshUser }}>
         {children}
      </UserContext.Provider>
   )
}
