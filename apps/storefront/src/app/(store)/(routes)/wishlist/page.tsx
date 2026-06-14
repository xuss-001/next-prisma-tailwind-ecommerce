'use client'

import { WishlistGrid } from '@/app/(store)/(routes)/wishlist/components/grid'
import { Heading } from '@/components/native/heading'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { isVariableValid } from '@/lib/utils'
import { useUserContext } from '@/state/User'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'

export default function WishlistPage() {
   const { authenticated } = useAuthenticated()
   const { user, loading } = useUserContext()

   const [items, setItems] = useState([])
   const [isLoading, setIsLoading] = useState(true)
   const loadAbortControllerRef = useRef(null)
   const removeAbortControllerRef = useRef(null)
   const router = useRouter()

   const abortLoadRequest = useCallback(() => {
      if (loadAbortControllerRef.current) {
         loadAbortControllerRef.current.abort()
         loadAbortControllerRef.current = null
      }
   }, [])

   const abortRemoveRequest = useCallback(() => {
      if (removeAbortControllerRef.current) {
         removeAbortControllerRef.current.abort()
         removeAbortControllerRef.current = null
      }
   }, [])

   useEffect(() => {
      return () => {
         abortLoadRequest()
         abortRemoveRequest()
      }
   }, [abortLoadRequest, abortRemoveRequest])

   useEffect(() => {
      if (!loading && !isVariableValid(user)) router.push('/')
   }, [user, loading, router])

   useEffect(() => {
      async function getWishlist() {
         try {
            setIsLoading(true)
            abortLoadRequest()
            const controller = new AbortController()
            loadAbortControllerRef.current = controller

            const response = await fetch(`/api/wishlist`, {
               cache: 'no-store',
               signal: controller.signal,
            })

            if (!response.ok) {
               console.error('Failed to fetch wishlist:', response.statusText)
               setItems([])
               return
            }

            const json = await response.json()
            setItems(Array.isArray(json) ? json : [])
         } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') return
            console.error({ error })
            setItems([])
         } finally {
            if (loadAbortControllerRef.current?.signal.aborted) return
            setIsLoading(false)
         }
      }

      if (authenticated) {
         getWishlist()
      } else {
         setIsLoading(false)
      }
   }, [authenticated, abortLoadRequest])

   const handleRemove = useCallback(async (productId) => {
      try {
         abortRemoveRequest()
         const controller = new AbortController()
         removeAbortControllerRef.current = controller

         const response = await fetch(`/api/wishlist`, {
            method: 'DELETE',
            body: JSON.stringify({ productId }),
            cache: 'no-store',
            headers: {
               'Content-Type': 'application/json',
            },
            signal: controller.signal,
         })

         if (response.ok) {
            setItems((prevItems) =>
               Array.isArray(prevItems)
                  ? prevItems.filter((item) => item.id !== productId)
                  : []
            )
         }
      } catch (error) {
         if (error instanceof DOMException && error.name === 'AbortError') return
         console.error({ error })
      }
   }, [abortRemoveRequest])

   return (
      <>
         <Heading
            title="Wishlist"
            description="Below is a list of products you have saved to your wishlist."
         />
         <WishlistGrid items={items} onRemove={handleRemove} loading={isLoading} />
      </>
   )
}
