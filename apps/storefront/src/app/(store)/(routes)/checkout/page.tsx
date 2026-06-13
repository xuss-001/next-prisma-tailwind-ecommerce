'use client'

import { Button } from '@/components/ui/button'
import {
   Card,
   CardContent,
   CardFooter,
   CardHeader,
   CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader } from '@/components/ui/loader'
import {
   Select,
   SelectContent,
   SelectItem,
   SelectTrigger,
   SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/native/separator'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { isVariableValid } from '@/lib/utils'
import { useCartContext } from '@/state/Cart'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-hot-toast'

export default function CheckoutPage() {
   const { authenticated } = useAuthenticated()
   const { cart, refreshCart } = useCartContext()
   const router = useRouter()

   const [addresses, setAddresses] = useState([])
   const [selectedAddressId, setSelectedAddressId] = useState('')
   const [discountCode, setDiscountCode] = useState('')
   const [submitting, setSubmitting] = useState(false)
   const submitLock = useRef(false)
   const abortControllerRef = useRef(null)

   useEffect(() => {
      return () => {
         abortControllerRef.current?.abort()
      }
   }, [])

   useEffect(() => {
      async function fetchAddresses() {
         try {
            const response = await fetch('/api/addresses', { cache: 'no-store' })
            if (response.ok) {
               const json = await response.json()
               setAddresses(json)
               if (json.length > 0) {
                  setSelectedAddressId(json[0].id)
               }
            }
         } catch (error) {
            console.error({ error })
         }
      }

      if (authenticated) fetchAddresses()
   }, [authenticated])

   function calculateCosts() {
      let total = 0,
         discount = 0

      if (isVariableValid(cart?.items)) {
         for (const item of cart?.items) {
            total += item?.count * item?.product?.price
            discount += item?.count * item?.product?.discount
         }
      }

      const afterDiscount = total - discount
      const tax = afterDiscount * 0.09
      const payable = afterDiscount + tax

      return {
         total: total.toFixed(2),
         discount: discount.toFixed(2),
         tax: tax.toFixed(2),
         payable: payable.toFixed(2),
      }
   }

   async function onSubmit() {
      if (submitLock.current) {
         return
      }

      if (!selectedAddressId) {
         toast.error('Please select a shipping address.')
         return
      }

      if (!isVariableValid(cart?.items) || cart.items.length === 0) {
         toast.error('Your cart is empty.')
         return
      }

      submitLock.current = true
      setSubmitting(true)

      try {
         const body: any = { addressId: selectedAddressId }
         if (discountCode.trim()) {
            body.discountCode = discountCode.trim()
         }

         abortControllerRef.current = new AbortController()

         const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            cache: 'no-store',
            signal: abortControllerRef.current.signal,
         })

         if (!response.ok) {
            const message = await response.text()
            throw new Error(message || 'Failed to place order')
         }

         await refreshCart()
         toast.success('Order placed successfully!')
         router.push('/profile/orders')
      } catch (error) {
         if (error.name !== 'AbortError') {
            toast.error(error.message || 'Something went wrong.')
         }
      } finally {
         setSubmitting(false)
      }
   }

   const costs = calculateCosts()

   if (!isVariableValid(cart?.items) || cart.items.length === 0) {
      return (
         <div className="min-h-screen py-12">
            <div className="container mx-auto p-4">
               <h2 className="text-3xl font-bold tracking-tight">Checkout</h2>
               <p className="text-sm text-muted-foreground mb-4">
                  Your cart is empty.
               </p>
               <Button onClick={() => router.push('/')}>Continue Shopping</Button>
            </div>
         </div>
      )
   }

   return (
      <div className="min-h-screen py-12">
         <div className="container mx-auto p-4">
            <h2 className="text-3xl font-bold tracking-tight">Checkout</h2>
            <p className="text-sm text-muted-foreground mb-4">
               Review your order and complete your purchase.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
               <div className="md:col-span-2 space-y-3">
                  <Card>
                     <CardHeader className="p-4 pb-0">
                        <CardTitle className="text-lg">Shipping Address</CardTitle>
                     </CardHeader>
                     <CardContent className="p-4">
                        {addresses.length === 0 ? (
                           <div className="space-y-2">
                              <p className="text-sm text-muted-foreground">
                                 No addresses found. Please add an address first.
                              </p>
                              <Button
                                 variant="outline"
                                 onClick={() =>
                                    router.push('/profile/addresses')
                                 }
                              >
                                 Add Address
                              </Button>
                           </div>
                        ) : (
                           <div className="space-y-2">
                              <Label htmlFor="address">Select Address</Label>
                              <Select
                                 value={selectedAddressId}
                                 onValueChange={setSelectedAddressId}
                              >
                                 <SelectTrigger id="address">
                                    <SelectValue placeholder="Select an address" />
                                 </SelectTrigger>
                                 <SelectContent>
                                    {addresses.map((addr) => (
                                       <SelectItem key={addr.id} value={addr.id}>
                                          {addr.city}, {addr.address} -{' '}
                                          {addr.postalCode}
                                       </SelectItem>
                                    ))}
                                 </SelectContent>
                              </Select>
                           </div>
                        )}
                     </CardContent>
                  </Card>

                  <Card>
                     <CardHeader className="p-4 pb-0">
                        <CardTitle className="text-lg">Discount Code</CardTitle>
                     </CardHeader>
                     <CardContent className="p-4">
                        <div className="space-y-2">
                           <Label htmlFor="discount">Code (optional)</Label>
                           <Input
                              id="discount"
                              placeholder="Enter discount code"
                              value={discountCode}
                              onChange={(e) => setDiscountCode(e.target.value)}
                           />
                        </div>
                     </CardContent>
                  </Card>

                  <Card>
                     <CardHeader className="p-4 pb-0">
                        <CardTitle className="text-lg">Order Items</CardTitle>
                     </CardHeader>
                     <CardContent className="p-4">
                        <div className="space-y-3">
                           {cart.items.map((item, index) => (
                              <div
                                 key={index}
                                 className="flex items-center justify-between"
                              >
                                 <div>
                                    <p className="font-medium text-sm">
                                       {item.product?.title}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                       Qty: {item.count} × $
                                       {item.product?.price.toFixed(2)}
                                    </p>
                                 </div>
                                 <p className="font-medium text-sm">
                                    $
                                    {(
                                       item.count * item.product?.price
                                    ).toFixed(2)}
                                 </p>
                              </div>
                           ))}
                        </div>
                     </CardContent>
                  </Card>
               </div>

               <div>
                  <Card>
                     <CardHeader className="p-4 pb-0">
                        <CardTitle className="text-lg">Order Summary</CardTitle>
                     </CardHeader>
                     <CardContent className="p-4 text-sm">
                        <div className="block space-y-[1vh]">
                           <div className="flex justify-between">
                              <p>Total</p>
                              <h3>${costs.total}</h3>
                           </div>
                           <div className="flex justify-between">
                              <p>Discount</p>
                              <h3>${costs.discount}</h3>
                           </div>
                           <div className="flex justify-between">
                              <p>Tax (9%)</p>
                              <h3>${costs.tax}</h3>
                           </div>
                        </div>
                        <Separator className="my-4" />
                        <div className="flex justify-between font-bold">
                           <p>Payable</p>
                           <h3>${costs.payable}</h3>
                        </div>
                     </CardContent>
                     <Separator />
                     <CardFooter className="p-4">
                        <Button
                           className="w-full"
                           disabled={
                              submitting ||
                              !selectedAddressId ||
                              addresses.length === 0
                           }
                           onClick={onSubmit}
                        >
                           {submitting ? <Loader /> : 'Place Order'}
                        </Button>
                     </CardFooter>
                  </Card>
               </div>
            </div>
         </div>
      </div>
   )
}
