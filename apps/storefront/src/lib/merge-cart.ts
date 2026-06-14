import prisma from '@/lib/prisma'

type LocalCartItem = {
   productId: string
   count: number
}

type LocalCart = {
   items: LocalCartItem[]
}

export async function mergeLocalCart(
   userId: string,
   localCart: LocalCart | undefined
) {
   if (!localCart?.items?.length) return

   await prisma.$transaction(async (tx) => {
      const validProductIds = (
         await tx.product.findMany({
            where: {
               id: { in: localCart.items.map((item) => item.productId) },
               isAvailable: true,
            },
            select: { id: true },
         })
      ).map((product) => product.id)

      const validItems = localCart.items.filter((item) =>
         validProductIds.includes(item.productId)
      )

      if (!validItems.length) return

      await tx.cart.upsert({
         where: { userId },
         create: { userId },
         update: {},
      })

      await Promise.all(
         validItems.map((item) =>
            tx.cartItem.upsert({
               where: {
                  UniqueCartItem: { cartId: userId, productId: item.productId },
               },
               update: { count: { increment: item.count } },
               create: {
                  cartId: userId,
                  productId: item.productId,
                  count: item.count,
               },
            })
         )
      )
   })
}
