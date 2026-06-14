import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const user = await prisma.user.findUnique({
         where: { id: userId },
         include: { wishlist: true },
      })

      if (!user) {
         return new NextResponse('User not found', { status: 404 })
      }

      return NextResponse.json(user.wishlist || [])
   } catch (error) {
      console.error('[WISHLIST_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const { productId } = await req.json()

      if (!productId) {
         return new NextResponse('Product ID is required', { status: 400 })
      }

      const product = await prisma.product.findUnique({
         where: { id: productId },
      })

      if (!product) {
         return new NextResponse('Product not found', { status: 404 })
      }

      const user = await prisma.user.update({
         where: { id: userId },
         data: {
            wishlist: {
               connect: {
                  id: productId,
               },
            },
         },
         include: { wishlist: true },
      })

      return NextResponse.json(user.wishlist || [])
   } catch (error) {
      console.error('[WISHLIST_POST]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function DELETE(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const { productId } = await req.json()

      if (!productId) {
         return new NextResponse('Product ID is required', { status: 400 })
      }

      const user = await prisma.user.update({
         where: { id: userId },
         data: {
            wishlist: {
               disconnect: {
                  id: productId,
               },
            },
         },
         include: { wishlist: true },
      })

      return NextResponse.json(user.wishlist || [])
   } catch (error) {
      console.error('[WISHLIST_DELETE]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
