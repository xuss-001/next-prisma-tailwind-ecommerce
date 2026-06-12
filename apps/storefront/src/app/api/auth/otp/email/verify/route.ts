import { signJWT } from '@/lib/jwt'
import prisma from '@/lib/prisma'
import { getErrorResponse } from '@/lib/utils'
import { NextRequest, NextResponse } from 'next/server'
import { ZodError } from 'zod'

export async function POST(req: NextRequest) {
   try {
      const expiryMinutes = 30 * 24 * 60
      const tokenMaxAge = expiryMinutes * 60
      const BAN_CHECK_INTERVAL_SEC = 60

      const { email, OTP, cart } = await req.json()

      const user = await prisma.user.findUniqueOrThrow({
         where: { email: email.toString().toLowerCase(), OTP },
      })

      if (user.isBanned) {
         return getErrorResponse(403, 'ACCOUNT_BANNED')
      }

      await prisma.user.update({
         where: { id: user.id },
         data: { isEmailVerified: true },
      })

      if (cart?.items?.length > 0) {
         for (const item of cart.items) {
            const { count, productId } = item

            await prisma.cart.upsert({
               where: {
                  userId: user.id,
               },
               create: {
                  user: {
                     connect: {
                        id: user.id,
                     },
                  },
               },
               update: {
                  items: {
                     upsert: {
                        where: {
                           UniqueCartItem: {
                              cartId: user.id,
                              productId,
                           },
                        },
                        update: {
                           count,
                        },
                        create: {
                           productId,
                           count,
                        },
                     },
                  },
               },
            })
         }
      }

      const token = await signJWT(
         { sub: user.id, isBanned: false },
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

      const bcPayload = Buffer.from(
         JSON.stringify({ t: Date.now(), b: false })
      ).toString('base64')

      await Promise.all([
         response.cookies.set(cookieOptions),
         response.cookies.set({
            name: 'logged-in',
            value: 'true',
            maxAge: tokenMaxAge,
         }),
         response.cookies.set({
            name: 'bc',
            value: bcPayload,
            httpOnly: true,
            path: '/',
            secure: process.env.NODE_ENV !== 'development',
            maxAge: BAN_CHECK_INTERVAL_SEC,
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
