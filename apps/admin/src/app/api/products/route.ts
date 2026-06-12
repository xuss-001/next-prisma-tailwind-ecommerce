import prisma from '@/lib/prisma'
import { buildProductWhereInput, getProductOrderBy } from '@persepolis/product-query'
import { Prisma } from '@prisma/client'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const { data } = await req.json()

      const where = buildProductWhereInput<Prisma.ProductWhereInput>({
         categoryId: data?.categoryId,
         category: data?.category,
         isFeatured: data?.isFeatured,
         isAvailable: data?.isAvailable,
         brandId: data?.brandId,
         brand: data?.brand,
      })

      const orderBy = getProductOrderBy<Prisma.ProductOrderByWithRelationInput>(
         data?.sort
      )

      const products = await prisma.product.findMany({
         where,
         orderBy,
         include: {
            categories: true,
            brand: true,
            orders: true,
         },
      })

      return NextResponse.json(products)
   } catch (error) {
      console.error('[PRODUCTS_POST]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}

export async function GET(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const { searchParams } = new URL(req.url)
      const categoryId = searchParams.get('categoryId') || undefined
      const isFeatured = searchParams.get('isFeatured') || undefined
      const isAvailable = searchParams.get('isAvailable') || undefined
      const category = searchParams.get('category') || undefined
      const brandId = searchParams.get('brandId') || undefined
      const brand = searchParams.get('brand') || undefined
      const sort = searchParams.get('sort') || undefined

      const where = buildProductWhereInput<Prisma.ProductWhereInput>({
         categoryId,
         category,
         isFeatured,
         isAvailable,
         brandId,
         brand,
      })

      const orderBy = getProductOrderBy<Prisma.ProductOrderByWithRelationInput>(sort)

      const products = await prisma.product.findMany({
         where,
         orderBy,
         include: {
            categories: true,
            brand: true,
            orders: true,
         },
      })

      return NextResponse.json(products)
   } catch (error) {
      console.error('[PRODUCTS_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
