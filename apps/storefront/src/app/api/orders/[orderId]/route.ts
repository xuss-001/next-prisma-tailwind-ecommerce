import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(
   req: Request,
   { params }: { params: { orderId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      if (!params.orderId) {
         return new NextResponse('Order id is required', { status: 400 })
      }

      const order = await prisma.order.findUniqueOrThrow({
         where: {
            id: params.orderId,
            userId,
         },
         include: {
            address: true,
            discountCode: true,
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
   } catch (error) {
      console.error('[ORDER_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function PATCH(
   req: Request,
   { params }: { params: { orderId: string } }
) {
   try {
      if (!params.orderId) {
         return new NextResponse('Order Id is required', { status: 400 })
      }

      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const body = await req.json()
      const data = body.data || body

      const { status, shipping, payable, discount, isPaid, isCompleted } = data

      const order = await prisma.order.update({
         where: {
            id: params.orderId,
            userId,
         },
         data: {
            status,
            shipping,
            payable,
            discount,
            isPaid,
            isCompleted,
         },
      })

      return NextResponse.json(order)
   } catch (error) {
      console.error('[ORDER_PATCH]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
