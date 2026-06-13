import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(
   req: Request,
   { params }: { params: { paymentId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      if (!params.paymentId) {
         return new NextResponse('Payment id is required', { status: 400 })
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
   } catch (error) {
      console.error('[PAYMENT_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function PATCH(
   req: Request,
   { params }: { params: { paymentId: string } }
) {
   try {
      if (!params.paymentId) {
         return new NextResponse('Payment Id is required', { status: 400 })
      }

      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const body = await req.json()
      const data = body.data || body

      const { status, shipping, payable, discount, isPaid, isCompleted } = data

      const payment = await prisma.payment.update({
         where: {
            id: params.paymentId,
         },
         data: {
            status,
            isSuccessful: isPaid,
            payable,
         },
      })

      return NextResponse.json(payment)
   } catch (error) {
      console.error('[PAYMENT_PATCH]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function DELETE(
   req: Request,
   { params }: { params: { paymentId: string } }
) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const payment = await prisma.payment.delete({
         where: {
            id: params.paymentId,
         },
      })

      return NextResponse.json(payment)
   } catch (error) {
      console.error('[PAYMENT_DELETE]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
