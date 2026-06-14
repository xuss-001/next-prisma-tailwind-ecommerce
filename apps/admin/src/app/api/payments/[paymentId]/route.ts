import { getErrorResponse } from '@/lib/utils'
import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'

const paymentStatusEnum = z.enum([
   'Processing',
   'Paid',
   'Failed',
   'Denied',
])

const updatePaymentSchema = z.object({
   status: paymentStatusEnum.optional(),
   refId: z.string().min(1).optional(),
   cardPan: z.string().optional().nullable(),
   cardHash: z.string().optional().nullable(),
   fee: z.coerce.number().min(0).optional().nullable(),
   isSuccessful: z.boolean().optional(),
   payable: z.coerce.number().min(0).optional(),
   providerId: z.string().min(1).optional(),
   orderId: z.string().min(1).optional(),
})

export async function GET(
   req: Request,
   { params }: { params: { paymentId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      if (!params.paymentId) {
         return getErrorResponse(400, 'Payment id is required')
      }

      const payment = await prisma.payment.findUniqueOrThrow({
         where: {
            id: params.paymentId,
         },
         include: {
            provider: true,
            user: true,
            order: true,
         },
      })

      return NextResponse.json(payment)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[PAYMENT_GET]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function PATCH(
   req: Request,
   { params }: { params: { paymentId: string } }
) {
   try {
      if (!params.paymentId) {
         return getErrorResponse(400, 'Payment Id is required')
      }

      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const body = await req.json()
      const input = body.data || body

      const data = updatePaymentSchema.parse(input)

      const updateData: any = {}

      if (data.status !== undefined) updateData.status = data.status
      if (data.refId !== undefined) updateData.refId = data.refId
      if (data.cardPan !== undefined) updateData.cardPan = data.cardPan
      if (data.cardHash !== undefined) updateData.cardHash = data.cardHash
      if (data.fee !== undefined) updateData.fee = data.fee
      if (data.isSuccessful !== undefined)
         updateData.isSuccessful = data.isSuccessful
      if (data.payable !== undefined) updateData.payable = data.payable

      if (data.providerId) {
         updateData.provider = {
            connect: { id: data.providerId },
         }
      }
      if (data.orderId) {
         updateData.order = {
            connect: { id: data.orderId },
         }
      }

      const payment = await prisma.payment.update({
         where: {
            id: params.paymentId,
         },
         data: updateData,
      })

      return NextResponse.json(payment)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[PAYMENT_PATCH]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function DELETE(
   req: Request,
   { params }: { params: { paymentId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const payment = await prisma.payment.delete({
         where: {
            id: params.paymentId,
         },
      })

      return NextResponse.json(payment)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[PAYMENT_DELETE]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}
