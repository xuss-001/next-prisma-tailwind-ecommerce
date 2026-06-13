import { getLocalCart, writeLocalCart } from '@/lib/cart'
import { isVariableValid } from '@/lib/utils'
import { useUserContext } from '@/state/User'
import React, { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext({
   cart: null,
   loading: true,
   refreshCart: () => {},
   dispatchCart: (object) => {},
})

export const useCartContext = () => {
   return useContext(CartContext)
}

export const CartContextProvider = ({ children }) => {
   const { refreshUser, user } = useUserContext()

   const [cart, setCart] = useState(null)
   const [loading, setLoading] = useState(true)

   const dispatchCart = async (cart) => {
      setCart(cart)
      writeLocalCart(cart)
   }

   const refreshCart = async () => {
      setLoading(true)

      if (isVariableValid(user)) {
         try {
            const response = await fetch('/api/cart', { cache: 'no-store' })
            if (response.ok) {
               const freshCart = await response.json()
               setCart(freshCart)
               writeLocalCart(freshCart)
            } else {
               setCart({ items: [] })
               writeLocalCart({ items: [] })
            }
         } catch (error) {
            console.error({ error })
            setCart({ items: [] })
            writeLocalCart({ items: [] })
         }
      }
      if (!isVariableValid(user)) setCart(getLocalCart())

      setLoading(false)
   }

   useEffect(() => {
      if (isVariableValid(user)) {
         setCart(user?.cart)
         writeLocalCart(user?.cart)
      }
      if (!isVariableValid(getLocalCart())) writeLocalCart({ items: [] })
      if (!isVariableValid(user)) setCart(getLocalCart())

      setLoading(false)
   }, [user])

   return (
      <CartContext.Provider
         value={{ cart, loading, refreshCart, dispatchCart }}
      >
         {children}
      </CartContext.Provider>
   )
}
