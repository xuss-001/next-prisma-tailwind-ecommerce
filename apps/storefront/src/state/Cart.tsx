import { getLocalCart, writeLocalCart } from '@/lib/cart'
import { isVariableValid } from '@/lib/utils'
import { useAuthenticated } from '@/hooks/useAuthentication'
import { useUserContext } from '@/state/User'
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'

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
   const { userId } = useAuthenticated()
   const { user } = useUserContext()

   const [cart, setCart] = useState(null)
   const [loading, setLoading] = useState(true)

   const dispatchCart = useCallback(async (newCart) => {
      setCart(newCart)
      writeLocalCart(newCart)
   }, [])

   const refreshCart = useCallback(async () => {
      setLoading(true)

      if (userId && isVariableValid(user)) {
         setCart(user?.cart)
         writeLocalCart(user?.cart)
      } else {
         const localCart = getLocalCart()
         if (!isVariableValid(localCart)) writeLocalCart({ items: [] })
         setCart(getLocalCart())
      }

      setLoading(false)
   }, [userId, user])

   useEffect(() => {
      if (userId && isVariableValid(user)) {
         setCart(user?.cart)
         writeLocalCart(user?.cart)
         setLoading(false)
      } else if (!userId) {
         const localCart = getLocalCart()
         if (!isVariableValid(localCart)) writeLocalCart({ items: [] })
         setCart(getLocalCart())
         setLoading(false)
      }
   }, [userId, user])

   return (
      <CartContext.Provider
         value={{ cart, loading, refreshCart, dispatchCart }}
      >
         {children}
      </CartContext.Provider>
   )
}
