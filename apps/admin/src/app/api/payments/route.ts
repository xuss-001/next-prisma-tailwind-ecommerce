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

const createPaymentSchema = z.object({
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

const updatePaymentSchema = createPaymentSchema.partial()

const paginationSchema = z.object({
   page: z.coerce.number().int().min(1).optional(),
   limit: z.coerce.number().int().min(1).max(100).optional(),
})

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const { searchParams } = new URL(req.url)
      const { page, limit } = paginationSchema.parse({
         page: searchParams.get('page'),
         limit: searchParams.get('limit'),
      })

      const include = {
         provider: true,
         user: {
            select: {
               id: true,
               name: true,
               email: true,
               phone: true,
            },
         },
         order: {
            select: {
               id: true,
               number: true,
               status: true,
            },
         },
      }

      let payments
      let total

      if (page && limit) {
         const skip = (page - 1) * limit

         ;[payments, total] = await Promise.all([
            prisma.payment.findMany({
               skip,
               take: limit,
               include,
               orderBy: {
                  createdAt: 'desc',
               },
            }),
            prisma.payment.count(),
         ])

         return NextResponse.json({
            data: payments,
            pagination: {
               page,
               limit,
               total,
               totalPages: Math.ceil(total / limit),
            },
         })
      } else {
         payments = await prisma.payment.findMany({
            include,
            orderBy: {
               createdAt: 'desc',
            },
         })

         return NextResponse.json(payments)
      }
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[PAYMENTS_GET]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const body = await req.json()
      const input = body.data || body

      const data = createPaymentSchema.parse(input)

      const paymentData: any = {
         status: data.status || 'Processing',
         isSuccessful: data.isSuccessful || false,
         payable: data.payable || 0,
         refId: data.refId || `ref_${Date.now()}`,
         user: {
            connect: {
               id: userId,
            },
         },
      }

      if (data.cardPan !== undefined) paymentData.cardPan = data.cardPan
      if (data.cardHash !== undefined) paymentData.cardHash = data.cardHash
      if (data.fee !== undefined) paymentData.fee = data.fee
      if (data.providerId) {
         paymentData.provider = {
            connect: { id: data.providerId },
         }
      }
      if (data.orderId) {
         paymentData.order = {
            connect: { id: data.orderId },
         }
      }

      const payment = await prisma.payment.create({
         data: paymentData,
      })

      return NextResponse.json(payment)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[PAYMENT_POST]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}
