import { getErrorResponse } from '@/lib/utils'
import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'

const orderStatusEnum = z.enum([
   'Processing',
   'Shipped',
   'Delivered',
   'ReturnProcessing',
   'ReturnCompleted',
   'Cancelled',
   'RefundProcessing',
   'RefundCompleted',
   'Denied',
])

const updateOrderSchema = z.object({
   status: orderStatusEnum.optional(),
   total: z.coerce.number().min(0).optional(),
   shipping: z.coerce.number().min(0).optional(),
   payable: z.coerce.number().min(0).optional(),
   tax: z.coerce.number().min(0).optional(),
   discount: z.coerce.number().min(0).optional(),
   isPaid: z.boolean().optional(),
   isCompleted: z.boolean().optional(),
})

export async function GET(
   req: Request,
   { params }: { params: { orderId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      if (!params.orderId) {
         return getErrorResponse(400, 'Order id is required')
      }

      const order = await prisma.order.findUniqueOrThrow({
         where: {
            id: params.orderId,
         },
         include: {
            address: true,
            discountCode: true,
            user: {
               include: {
                  addresses: true,
                  payments: true,
                  orders: true,
               },
            },
            payments: {
               include: {
                  provider: true,
               },
            },
            orderItems: {
               include: {
                  product: true,
               },
            },
            refund: true,
         },
      })

      return NextResponse.json(order)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[ORDER_GET]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function PATCH(
   req: Request,
   { params }: { params: { orderId: string } }
) {
   try {
      if (!params.orderId) {
         return getErrorResponse(400, 'Order Id is required')
      }

      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const body = await req.json()
      const input = body.data || body

      const data = updateOrderSchema.parse(input)

      const order = await prisma.order.update({
         where: {
            id: params.orderId,
         },
         data,
      })

      return NextResponse.json(order)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[ORDER_PATCH]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function DELETE(
   req: Request,
   { params }: { params: { orderId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      await prisma.orderItem.deleteMany({
         where: {
            orderId: params.orderId,
         },
      })

      const order = await prisma.order.delete({
         where: {
            id: params.orderId,
         },
      })

      return NextResponse.json(order)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[ORDER_DELETE]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}
