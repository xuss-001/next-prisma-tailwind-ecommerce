import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const orders = await prisma.order.findMany({
         include: {
            address: true,
            discountCode: true,
            user: true,
            payments: true,
            orderItems: {
               include: {
                  product: true,
               },
            },
            refund: true,
         },
         orderBy: {
            createdAt: 'desc',
         },
      })

      return NextResponse.json(orders)
   } catch (error) {
      console.error('[ORDERS_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const body = await req.json()
      const data = body.data || body

      const { status, shipping, payable, discount, isPaid, isCompleted } = data

      const order = await prisma.order.create({
         data: {
            status: status || 'Processing',
            shipping: shipping || 0,
            payable: payable || 0,
            discount: discount || 0,
            isPaid: isPaid || false,
            isCompleted: isCompleted || false,
            total: 0,
            tax: 0,
            user: {
               connect: {
                  id: userId,
               },
            },
         },
      })

      return NextResponse.json(order)
   } catch (error) {
      console.error('[ORDER_POST]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
