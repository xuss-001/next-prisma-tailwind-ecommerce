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

const createOrderSchema = z.object({
   status: orderStatusEnum.optional(),
   total: z.coerce.number().min(0).optional(),
   shipping: z.coerce.number().min(0).optional(),
   payable: z.coerce.number().min(0).optional(),
   tax: z.coerce.number().min(0).optional(),
   discount: z.coerce.number().min(0).optional(),
   isPaid: z.boolean().optional(),
   isCompleted: z.boolean().optional(),
   userId: z.string().min(1).optional(),
})

const updateOrderSchema = createOrderSchema.partial()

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
         address: true,
         discountCode: true,
         user: {
            select: {
               id: true,
               name: true,
               email: true,
               phone: true,
            },
         },
         payments: true,
         orderItems: {
            include: {
               product: true,
            },
         },
         refund: true,
      }

      let orders
      let total

      if (page && limit) {
         const skip = (page - 1) * limit

         ;[orders, total] = await Promise.all([
            prisma.order.findMany({
               skip,
               take: limit,
               include,
               orderBy: {
                  createdAt: 'desc',
               },
            }),
            prisma.order.count(),
         ])

         return NextResponse.json({
            data: orders,
            pagination: {
               page,
               limit,
               total,
               totalPages: Math.ceil(total / limit),
            },
         })
      } else {
         orders = await prisma.order.findMany({
            include,
            orderBy: {
               createdAt: 'desc',
            },
         })

         return NextResponse.json(orders)
      }
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[ORDERS_GET]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

function calculateOrderAmounts({
   total,
   tax,
   shipping,
   payable,
   discount,
}: {
   total?: number
   tax?: number
   shipping?: number
   payable?: number
   discount?: number
}) {
   const shippingVal = shipping ?? 0
   const discountVal = discount ?? 0
   const payableVal = payable ?? 0

   let totalVal = total
   let taxVal = tax

   if (totalVal === undefined || taxVal === undefined) {
      const afterDiscountWithShipping =
         payableVal > 0 ? payableVal - shippingVal : 0
      const beforeTax =
         afterDiscountWithShipping > 0
            ? afterDiscountWithShipping / 1.09
            : 0
      taxVal = parseFloat((beforeTax * 0.09).toFixed(2))
      totalVal = parseFloat(
         (beforeTax + discountVal).toFixed(2)
      )
   }

   return {
      total: totalVal,
      tax: taxVal,
      shipping: shippingVal,
      discount: discountVal,
      payable: payableVal,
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

      const data = createOrderSchema.parse(input)

      const amounts = calculateOrderAmounts({
         total: data.total,
         tax: data.tax,
         shipping: data.shipping,
         payable: data.payable,
         discount: data.discount,
      })

      const orderData: any = {
         status: data.status || 'Processing',
         total: amounts.total,
         shipping: amounts.shipping,
         payable: amounts.payable,
         tax: amounts.tax,
         discount: amounts.discount,
         isPaid: data.isPaid ?? false,
         isCompleted: data.isCompleted ?? false,
         user: {
            connect: {
               id: data.userId || userId,
            },
         },
      }

      const order = await prisma.order.create({
         data: orderData,
      })

      return NextResponse.json(order)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[ORDER_POST]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}
