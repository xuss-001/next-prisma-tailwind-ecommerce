import config from '@/config/site'
import Mail from '@/emails/order_notification_owner'
import prisma from '@/lib/prisma'
import { sendMail } from '@persepolis/mail'
import { render } from '@react-email/render'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const orders = await prisma.order.findMany({
         where: {
            userId,
         },
         include: {
            address: true,
            payments: true,
            refund: true,
            orderItems: true,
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

      const { addressId, discountCode } = await req.json()

      const { order, payable } = await prisma.$transaction(async (tx) => {
         const cart = await tx.cart.findUnique({
            where: { userId },
            include: {
               items: {
                  include: {
                     product: true,
                  },
               },
            },
         })

         if (!cart || !cart.items || cart.items.length === 0) {
            throw new Error('Cart is empty')
         }

         const deleteResult = await tx.cartItem.deleteMany({
            where: {
               cartId: userId,
               productId: { in: cart.items.map((item) => item.productId) },
            },
         })

         if (deleteResult.count !== cart.items.length) {
            throw new Error('Cart was modified during checkout')
         }

         const { tax, total, discount, payable } = calculateCosts({ cart })

         let discountCodeData = null
         if (discountCode) {
            const discountResult = await tx.discountCode.updateMany({
               where: {
                  code: discountCode,
                  stock: { gte: 1 },
               },
               data: {
                  stock: { decrement: 1 },
               },
            })

            if (discountResult.count === 0) {
               throw new Error('Discount code is not available')
            }

            discountCodeData = await tx.discountCode.findUnique({
               where: { code: discountCode },
            })
         }

         const stockResults = await Promise.all(
            cart.items.map((item) =>
               tx.product.updateMany({
                  where: {
                     id: item.productId,
                     stock: { gte: item.count },
                  },
                  data: {
                     stock: { decrement: item.count },
                  },
               })
            )
         )

         const failedIndexes: number[] = []
         for (let i = 0; i < stockResults.length; i++) {
            if (stockResults[i].count === 0) {
               failedIndexes.push(i)
            }
         }

         if (failedIndexes.length > 0) {
            const failedItems = failedIndexes.map((i) => cart.items[i])
            const products = await Promise.all(
               failedItems.map((item) =>
                  tx.product.findUnique({
                     where: { id: item.productId },
                     select: { stock: true, title: true },
                  })
               )
            )

            const messages = failedItems.map((item, idx) => {
               const product = products[idx]
               const availableStock = product?.stock ?? 0
               const productTitle = product?.title ?? item.productId
               return `${productTitle} (available: ${availableStock}, requested: ${item.count})`
            })

            throw new Error(
               `Insufficient stock for: ${messages.join(', ')}`
            )
         }

         const orderData: any = {
            user: {
               connect: { id: userId },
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
               create: cart.items.map((orderItem) => ({
                  count: orderItem.count,
                  price: orderItem.product.price,
                  discount: orderItem.product.discount,
                  product: {
                     connect: { id: orderItem.productId },
                  },
               })),
            },
         }

         if (discountCodeData) {
            orderData.discountCode = {
               connect: { id: discountCodeData.id },
            }
         }

         const createdOrder = await tx.order.create({
            data: orderData,
         })

         return { order: createdOrder, payable }
      })

      const owners = await prisma.owner.findMany()

      const notifications = await prisma.notification.createMany({
         data: owners.map((owner) => ({
            userId: owner.id,
            content: `Order #${order.number} was created with a value of $${payable}.`,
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
   } catch (error) {
      console.error('[ORDER_POST]', error)
      if (error?.code === 'P2002') {
         return new NextResponse('Order already placed', { status: 400 })
      }
      if (error instanceof Error && error.message === 'Cart is empty') {
         return new NextResponse(error.message, { status: 400 })
      }
      if (error instanceof Error && error.message === 'Cart was modified during checkout') {
         return new NextResponse(error.message, { status: 409 })
      }
      if (error instanceof Error && error.message.startsWith('Insufficient stock')) {
         return new NextResponse(error.message, { status: 400 })
      }
      if (error instanceof Error && error.message === 'Discount code is not available') {
         return new NextResponse(error.message, { status: 400 })
      }
      if (error?.code === 'P2025') {
         return new NextResponse('Cart not found', { status: 400 })
      }
      return new NextResponse('Internal error', { status: 500 })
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
