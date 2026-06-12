import prisma from '@/lib/prisma'
import { Prisma } from '@prisma/client'
import { NextResponse } from 'next/server'

function getOrderBy(
   sort: string | undefined
): Prisma.ProductOrderByWithRelationInput {
   switch (sort) {
      case 'featured':
         return {
            orders: {
               _count: 'desc',
            },
         }
      case 'most_expensive':
         return { price: 'desc' }
      case 'least_expensive':
         return { price: 'asc' }
      default:
         return { createdAt: 'desc' }
   }
}

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const { data } = await req.json()

      const where: Prisma.ProductWhereInput = {}

      if (data?.categoryId || data?.category) {
         where.categories = {
            some: {
               ...(data?.categoryId && { id: data.categoryId }),
               ...(data?.category && {
                  title: {
                     contains: data.category,
                     mode: 'insensitive',
                  },
               }),
            },
         }
      }

      if (typeof data?.isFeatured === 'boolean') {
         where.isFeatured = data.isFeatured
      }

      if (typeof data?.isAvailable === 'boolean') {
         where.isAvailable = data.isAvailable
      }

      if (data?.brandId) {
         where.brandId = data.brandId
      }

      if (data?.brand) {
         where.brand = {
            title: {
               contains: data.brand,
               mode: 'insensitive',
            },
         }
      }

      const orderBy = getOrderBy(data?.sort)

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
      const isFeatured = searchParams.get('isFeatured')
      const isAvailable = searchParams.get('isAvailable')
      const category = searchParams.get('category') || undefined
      const brandId = searchParams.get('brandId') || undefined
      const brand = searchParams.get('brand') || undefined
      const sort = searchParams.get('sort') || undefined

      const where: Prisma.ProductWhereInput = {}

      if (categoryId || category) {
         where.categories = {
            some: {
               ...(categoryId && { id: categoryId }),
               ...(category && {
                  title: {
                     contains: category,
                     mode: 'insensitive',
                  },
               }),
            },
         }
      }

      if (isFeatured === 'true') {
         where.isFeatured = true
      } else if (isFeatured === 'false') {
         where.isFeatured = false
      }

      if (isAvailable === 'true') {
         where.isAvailable = true
      } else if (isAvailable === 'false') {
         where.isAvailable = false
      }

      if (brandId) {
         where.brandId = brandId
      }

      if (brand) {
         where.brand = {
            title: {
               contains: brand,
               mode: 'insensitive',
            },
         }
      }

      const orderBy = getOrderBy(sort)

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
