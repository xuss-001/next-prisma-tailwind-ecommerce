'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useState } from 'react'

export function useSearchParamState(
   key: string,
   initialValue: string = ''
): [string, (value: string) => void] {
   const router = useRouter()
   const pathname = usePathname()
   const searchParams = useSearchParams()

   const [value, setValue] = useState<string>(initialValue)

   const updateValue = useCallback(
      (newValue: string) => {
         const current = new URLSearchParams(
            Array.from(searchParams.entries())
         )
         current.set(key, newValue)
         setValue(newValue)

         const search = current.toString()
         const query = search ? `?${search}` : ''

         router.replace(`${pathname}${query}`, {
            scroll: false,
         })
      },
      [key, searchParams, pathname, router]
   )

   return [value, updateValue]
}

export function useSearchParamToggle(
   key: string,
   initialValue: boolean = false
): [boolean, (value: boolean) => void] {
   const router = useRouter()
   const pathname = usePathname()
   const searchParams = useSearchParams()

   const [value, setValue] = useState<boolean>(initialValue)

   const updateValue = useCallback(
      (newValue: boolean) => {
         const current = new URLSearchParams(
            Array.from(searchParams.entries())
         )
         current.set(key, newValue ? 'true' : 'false')
         setValue(newValue)

         const search = current.toString()
         const query = search ? `?${search}` : ''

         router.replace(`${pathname}${query}`, {
            scroll: false,
         })
      },
      [key, searchParams, pathname, router]
   )

   return [value, updateValue]
}
