import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const payments = await prisma.payment.findMany({
         include: {
            provider: true,
            user: true,
            order: true,
         },
         orderBy: {
            createdAt: 'desc',
         },
      })

      return NextResponse.json(payments)
   } catch (error) {
      console.error('[PAYMENTS_GET]', error)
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

      const { status, isSuccessful, payable, providerId, orderId } = data

      const payment = await prisma.payment.create({
         data: {
            status: status || 'Processing',
            isSuccessful: isSuccessful || false,
            payable: payable || 0,
            refId: `ref_${Date.now()}`,
            provider: {
               connect: {
                  id: providerId,
               },
            },
            user: {
               connect: {
                  id: userId,
               },
            },
            order: {
               connect: {
                  id: orderId,
               },
            },
         },
      })

      return NextResponse.json(payment)
   } catch (error) {
      console.error('[PAYMENT_POST]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
