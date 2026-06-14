import { PrismaClient } from '@prisma/client'

type LocalCartItem = {
   productId: string
   count: number
}

type LocalCart = {
   items: LocalCartItem[]
}

export async function mergeLocalCart(
   prisma: PrismaClient,
   userId: string,
   localCart: LocalCart | undefined
) {
   if (!localCart?.items?.length) return

   await prisma.$transaction(async (tx) => {
      await tx.cart.upsert({
         where: { userId },
         create: { user: { connect: { id: userId } } },
         update: {},
      })

      await Promise.all(
         localCart.items.map((item) =>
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
