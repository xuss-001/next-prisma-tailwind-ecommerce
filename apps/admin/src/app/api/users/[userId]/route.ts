import { getErrorResponse } from '@/lib/utils'
import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'

const updateUserSchema = z.object({
   name: z.string().min(1).optional().nullable(),
   email: z.string().email().optional().nullable(),
   phone: z.string().min(1).optional().nullable(),
   isBanned: z.boolean().optional(),
})

export async function GET(
   req: Request,
   { params }: { params: { userId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      if (!params.userId) {
         return getErrorResponse(400, 'User id is required')
      }

      const user = await prisma.user.findUniqueOrThrow({
         where: {
            id: params.userId,
         },
         include: {
            addresses: true,
            payments: true,
            orders: {
               include: {
                  orderItems: {
                     include: {
                        product: true,
                     },
                  },
               },
            },
         },
      })

      return NextResponse.json(user)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[USER_GET]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function PATCH(
   req: Request,
   { params }: { params: { userId: string } }
) {
   try {
      if (!params.userId) {
         return getErrorResponse(400, 'User Id is required')
      }

      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const body = await req.json()
      const input = body.data || body

      const data = updateUserSchema.parse(input)

      const user = await prisma.user.update({
         where: {
            id: params.userId,
         },
         data,
      })

      return NextResponse.json(user)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[USER_PATCH]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function DELETE(
   req: Request,
   { params }: { params: { userId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      await prisma.address.deleteMany({
         where: {
            userId: params.userId,
         },
      })

      const user = await prisma.user.delete({
         where: {
            id: params.userId,
         },
      })

      return NextResponse.json(user)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[USER_DELETE]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}
