'use client'

import { Spinner } from '@/components/native/icons'
import { Button } from '@/components/ui/button'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { HeartIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'

export default function WishlistButton({ product }) {
   const { authenticated } = useAuthenticated()

   const [wishlist, setWishlist] = useState([])
   const [fetchingWishlist, setFetchingWishlist] = useState(true)
   const abortControllerRef = useRef(null)

   const abortPreviousRequest = useCallback(() => {
      if (abortControllerRef.current) {
         abortControllerRef.current.abort()
         abortControllerRef.current = null
      }
   }, [])

   const createNewAbortController = useCallback(() => {
      abortPreviousRequest()
      abortControllerRef.current = new AbortController()
      return abortControllerRef.current
   }, [abortPreviousRequest])

   useEffect(() => {
      return () => {
         abortPreviousRequest()
      }
   }, [abortPreviousRequest])

   useEffect(() => {
      async function getWishlist() {
         try {
            const controller = createNewAbortController()

            const response = await fetch(`/api/wishlist`, {
               cache: 'no-store',
               method: 'GET',
               signal: controller.signal,
            })

            if (!response.ok) {
               setWishlist([])
               setFetchingWishlist(false)
               return
            }

            const json = await response.json()
            setWishlist(Array.isArray(json) ? json : [])
            setFetchingWishlist(false)
         } catch (error) {
            if (error instanceof DOMException && error.name === 'AbortError') return
            console.error({ error })
            setWishlist([])
            setFetchingWishlist(false)
         }
      }

      if (authenticated) {
         getWishlist()
      } else {
         setFetchingWishlist(false)
      }
   }, [authenticated, createNewAbortController])

   function isProductInWishlist() {
      return Array.isArray(wishlist) && wishlist.some((item) => item?.id === product?.id)
   }

   async function onAddToWishlist() {
      if (fetchingWishlist) return

      try {
         setFetchingWishlist(true)
         const controller = createNewAbortController()

         const response = await fetch(`/api/wishlist`, {
            method: 'POST',
            body: JSON.stringify({ productId: product?.id }),
            cache: 'no-store',
            headers: {
               'Content-Type': 'application/json',
            },
            signal: controller.signal,
         })

         if (!response.ok) {
            setFetchingWishlist(false)
            return
         }

         const json = await response.json()
         setWishlist(Array.isArray(json) ? json : [])
         setFetchingWishlist(false)
      } catch (error) {
         if (error instanceof DOMException && error.name === 'AbortError') return
         console.error({ error })
         setFetchingWishlist(false)
      }
   }

   async function onRemoveFromWishlist() {
      if (fetchingWishlist) return

      try {
         setFetchingWishlist(true)
         const controller = createNewAbortController()

         const response = await fetch(`/api/wishlist`, {
            method: 'DELETE',
            body: JSON.stringify({ productId: product.id }),
            cache: 'no-store',
            headers: {
               'Content-Type': 'application/json',
            },
            signal: controller.signal,
         })

         if (!response.ok) {
            setFetchingWishlist(false)
            return
         }

         const json = await response.json()
         setWishlist(Array.isArray(json) ? json : [])
         setFetchingWishlist(false)
      } catch (error) {
         if (error instanceof DOMException && error.name === 'AbortError') return
         console.error({ error })
         setFetchingWishlist(false)
      }
   }

   if (!authenticated) {
      return
   }

   if (fetchingWishlist)
      return (
         <Button disabled>
            <Spinner />
         </Button>
      )

   if (isProductInWishlist()) {
      return (
         <Button
            variant="outline"
            className="flex gap-2"
            onClick={onRemoveFromWishlist}
         >
            <HeartIcon className="h-4" /> Remove from Wishlist
         </Button>
      )
   }

   return (
      <Button className="flex gap-2" onClick={onAddToWishlist}>
         <HeartIcon className="h-4" /> Add to Wishlist
      </Button>
   )
}
