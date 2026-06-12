import prisma from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
   try {
      const userId = req.headers.get('X-USER-ID')

      if (!userId) {
         return new NextResponse('Unauthorized', { status: 401 })
      }

      const { data } = await req.json()

      const where: any = {}

      if (data?.categoryId) {
         where.categories = {
            some: {
               id: data.categoryId,
            },
         }
      }

      if (data?.category) {
         where.categories = {
            some: {
               title: {
                  contains: data.category,
                  mode: 'insensitive',
               },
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

      const products = await prisma.product.findMany({
         where,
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

      const where: any = {}

      if (categoryId) {
         where.categories = {
            some: {
               id: categoryId,
            },
         }
      }

      if (category) {
         where.categories = {
            some: {
               title: {
                  contains: category,
                  mode: 'insensitive',
               },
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

      let orderBy: any = { createdAt: 'desc' }

      switch (sort) {
         case 'featured':
            orderBy = {
               orders: {
                  _count: 'desc',
               },
            }
            break
         case 'most_expensive':
            orderBy = { price: 'desc' }
            break
         case 'least_expensive':
            orderBy = { price: 'asc' }
            break
      }

      const products = await prisma.product.findMany({
         where,
         include: {
            categories: true,
            brand: true,
            orders: true,
         },
         orderBy,
      })

      return NextResponse.json(products)
   } catch (error) {
      console.error('[PRODUCTS_GET]', error)
      return new NextResponse('Internal error', { status: 500 })
   }
}
