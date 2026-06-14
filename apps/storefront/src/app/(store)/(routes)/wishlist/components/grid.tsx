'use client'

import { Card, CardContent } from '@/components/ui/card'
import { isVariableValid } from '@/lib/utils'
import { WishlistItem } from './item'
import { Skeleton } from './skeleton'

export const WishlistGrid = ({ items, onRemove, loading = false }) => {
   if (loading || !isVariableValid(items)) {
      return (
         <div className="mb-4 grid grid-cols-1 gap-3">
            {[...Array(5)].map((_, index) => (
               <Skeleton key={index} />
            ))}
         </div>
      )
   }

   if (items.length === 0) {
      return (
         <div className="mb-4 grid grid-cols-1 gap-3">
            <Card>
               <CardContent className="p-4">
                  <p>Your wishlist is empty...</p>
               </CardContent>
            </Card>
         </div>
      )
   }

   return (
      <div className="mb-4 grid grid-cols-1 gap-3">
         {items.map((product, index) => (
            <WishlistItem product={product} key={product?.id || index} onRemove={onRemove} />
         ))}
      </div>
   )
}
