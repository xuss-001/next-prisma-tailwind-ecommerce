'use client'

import { WishlistGrid } from '@/app/(store)/(routes)/wishlist/components/grid'
import { Heading } from '@/components/native/heading'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { isVariableValid, validateBoolean } from '@/lib/utils'
import { useUserContext } from '@/state/User'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function WishlistPage() {
   const { authenticated } = useAuthenticated()
   const { user, loading } = useUserContext()

   const [items, setItems] = useState(null)
   const router = useRouter()

   useEffect(() => {
      if (!loading && !isVariableValid(user)) router.push('/')
   }, [user, loading, router])

   useEffect(() => {
      async function getWishlist() {
         try {
            const response = await fetch(`/api/wishlist`, {
               cache: 'no-store',
            })

            const json = await response.json()

            setItems(json)
         } catch (error) {
            console.error({ error })
         }
      }

      if (authenticated) getWishlist()
   }, [authenticated])

   function handleRemove(productId) {
      setItems((prevItems) => prevItems?.filter((item) => item.id !== productId))
   }

   return (
      <>
         <Heading
            title="Wishlist"
            description="Below is a list of products you have saved to your wishlist."
         />
         <WishlistGrid items={items} onRemove={handleRemove} />
      </>
   )
}
