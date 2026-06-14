import { signJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { getErrorResponse } from '@/lib/utils'
import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'

export async function POST(req: NextRequest) {
   try {
      const expiryMinutes = 30 * 24 * 60
      const tokenMaxAge = expiryMinutes * 60

      const { email, OTP, cart } = await req.json()

      const user = await prisma.user.update({
         where: { email: email.toString().toLowerCase(), OTP },
         data: { isEmailVerified: true },
      })

      if (cart?.items?.length > 0) {
         await prisma.cart.upsert({
            where: { userId: user.id },
            create: { user: { connect: { id: user.id } } },
            update: {},
         })

         const existingItems = await prisma.cartItem.findMany({
            where: { cartId: user.id },
         })
         const existingMap = new Map(
            existingItems.map((item) => [item.productId, item.count])
         )

         const mergedItems = cart.items.map((item) => ({
            productId: item.productId,
            count: (existingMap.get(item.productId) ?? 0) + item.count,
         }))

         await prisma.$transaction(
            mergedItems.map((item) =>
               prisma.cartItem.upsert({
                  where: {
                     UniqueCartItem: {
                        cartId: user.id,
                        productId: item.productId,
                     },
                  },
                  update: { count: item.count },
                  create: {
                     cartId: user.id,
                     productId: item.productId,
                     count: item.count,
                  },
               })
            )
         )
      }

      const token = await signJWT(
         { sub: user.id },
         { exp: `${expiryMinutes}m` }
      )

      const cookieOptions = {
         name: 'token',
         value: token,
         httpOnly: true,
         path: '/',
         secure: process.env.NODE_ENV !== 'development',
         maxAge: tokenMaxAge,
      }

      const response = new NextResponse(
         JSON.stringify({
            status: 'success',
            token,
         }),
         {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
         }
      )

      await Promise.all([
         response.cookies.set(cookieOptions),
         response.cookies.set({
            name: 'logged-in',
            value: 'true',
            maxAge: tokenMaxAge,
         }),
      ])

      return response
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'failed validations', error)
      }

      return getErrorResponse(500, error.message)
   }
}
