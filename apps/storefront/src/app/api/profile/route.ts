import { getErrorResponse } from '@/lib/utils'
import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'

const updateProfileSchema = z.object({
   name: z.string().min(1).optional().nullable(),
   email: z.string().email().optional().nullable(),
   phone: z.string().min(1).optional().nullable(),
   birthday: z.string().optional().nullable(),
})

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const user = await prisma.user.findUniqueOrThrow({
         where: { id: userId, isEmailVerified: true },
         include: {
            cart: {
               include: {
                  items: {
                     include: {
                        product: true,
                     },
                  },
               },
            },
            addresses: true,
            wishlist: true,
         },
      })

      return NextResponse.json({
         phone: user.phone,
         email: user.email,
         name: user.name,
         birthday: user.birthday,
         addresses: user.addresses,
         wishlist: user.wishlist,
         cart: user.cart,
      })
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[PROFILE_GET]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function PATCH(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const body = await req.json()
      const input = body.data || body

      const data = updateProfileSchema.parse(input)

      const user = await prisma.user.update({
         where: {
            id: userId,
         },
         data,
      })

      return NextResponse.json({
         phone: user.phone,
         email: user.email,
         name: user.name,
         birthday: user.birthday,
      })
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[PROFILE_PATCH]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}
