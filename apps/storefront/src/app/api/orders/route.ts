import config from '@/config/site'
import Mail from '@/emails/order_notification_owner'
import { getErrorResponse } from '@/lib/utils'
import prisma from '@/lib/prisma'
import { sendMail } from '@persepolis/mail'
import { render } from '@react-email/render'
import { NextResponse } from 'next/server'
import { z, ZodError } from 'zod'

const createOrderSchema = z.object({
   addressId: z.string().min(1),
   discountCode: z.string().optional().nullable(),
})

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
         payments: true,
         refund: true,
         orderItems: true,
      }

      let orders
      let total

      if (page && limit) {
         const skip = (page - 1) * limit

         ;[orders, total] = await Promise.all([
            prisma.order.findMany({
               where: { userId },
               skip,
               take: limit,
               include,
               orderBy: {
                  createdAt: 'desc',
               },
            }),
            prisma.order.count({ where: { userId } }),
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
            where: { userId },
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

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return getErrorResponse(401, 'Unauthorized')
      }

      const body = await req.json()
      const { addressId, discountCode } = createOrderSchema.parse(body)

      if (discountCode) {
         await prisma.discountCode.findUniqueOrThrow({
            where: {
               code: discountCode,
               stock: {
                  gte: 1,
               },
            },
         })
      }

      const cart = await prisma.cart.findUniqueOrThrow({
         where: {
            userId,
         },
         include: {
            items: {
               include: {
                  product: true,
               },
            },
         },
      })

      const { tax, total, discount, payable } = calculateCosts({ cart })

      const order = await prisma.order.create({
         data: {
            user: {
               connect: {
                  id: userId,
               },
            },
            status: 'Processing',
            total,
            tax,
            payable,
            discount,
            shipping: 0,
            address: {
               connect: { id: addressId },
            },
            orderItems: {
               create: cart?.items.map((orderItem) => ({
                  count: orderItem.count,
                  price: orderItem.product.price,
                  discount: orderItem.product.discount,
                  product: {
                     connect: {
                        id: orderItem.productId,
                     },
                  },
               })),
            },
         },
      })

      const owners = await prisma.owner.findMany()

      await prisma.notification.createMany({
         data: owners.map((owner) => ({
            userId: owner.id,
            content: `Order #${order.number} was created was created with a value of $${payable}.`,
         })),
      })

      for (const owner of owners) {
         await sendMail({
            name: config.name,
            to: owner.email,
            subject: 'An order was created.',
            html: await render(
               Mail({
                  id: order.id,
                  payable: payable.toFixed(2),
                  orderNum: order.number.toString(),
               })
            ),
         })
      }

      return NextResponse.json(order)
   } catch (error: any) {
      if (error instanceof ZodError) {
         return getErrorResponse(400, 'Validation failed', error)
      }

      console.error('[ORDER_POST]', error)
      return getErrorResponse(500, error.message || 'Internal error')
   }
}

function calculateCosts({ cart }) {
   let total = 0,
      discount = 0

   for (const item of cart?.items) {
      total += item?.count * item?.product?.price
      discount += item?.count * item?.product?.discount
   }

   const afterDiscount = total - discount
   const tax = afterDiscount * 0.09
   const payable = afterDiscount + tax

   return {
      total: parseFloat(total.toFixed(2)),
      discount: parseFloat(discount.toFixed(2)),
      afterDiscount: parseFloat(afterDiscount.toFixed(2)),
      tax: parseFloat(tax.toFixed(2)),
      payable: parseFloat(payable.toFixed(2)),
   }
}
