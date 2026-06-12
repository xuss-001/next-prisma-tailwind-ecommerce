import { Button } from '@/components/ui/button'
import { Heading } from '@/components/ui/heading'
import { Separator } from '@/components/ui/separator'
import prisma from '@/lib/prisma'
import { formatter } from '@/lib/utils'
import { Plus } from 'lucide-react'
import Link from 'next/link'

import { ProductsTable } from './components/table'
import { ProductColumn } from './components/table'
import {
   SortBy,
   CategoriesCombobox,
   AvailableToggle,
} from './components/options'

export default async function ProductsPage({ searchParams }) {
   const { sort, isAvailable, category } = searchParams ?? null

   const orderBy = getOrderBy(sort)

   const categories = await prisma.category.findMany()

   const where: any = {}

   if (isAvailable === 'true') {
      where.isAvailable = true
   } else if (isAvailable === 'false') {
      where.isAvailable = false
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

   const products = await prisma.product.findMany({
      where,
      include: {
         orders: true,
         categories: true,
         brand: true,
      },
      orderBy,
   })

   const formattedProducts: ProductColumn[] = products.map((product) => ({
      id: product.id,
      title: product.title,
      price: formatter.format(product.price),
      discount: formatter.format(product.discount),
      category: product.categories[0]?.title || 'N/A',
      sales: product.orders.length,
      isAvailable: product.isAvailable,
   }))

   return (
      <div className="block space-y-4 my-6">
         <div className="flex items-center justify-between">
            <Heading
               title={`Products (${products.length})`}
               description="Manage products for your store"
            />
            <Link href="/products/new">
               <Button>
                  <Plus className="mr-2 h-4" /> Add New
               </Button>
            </Link>
         </div>
         <Separator />
         <div className="grid grid-cols-1 md:grid-cols-3 gap-2 mb-4">
            <SortBy initialData={sort} />
            <CategoriesCombobox
               initialCategory={category}
               categories={categories}
            />
            <AvailableToggle initialData={isAvailable} />
         </div>
         <ProductsTable data={formattedProducts} />
      </div>
   )
}

function getOrderBy(sort) {
   let orderBy

   switch (sort) {
      case 'featured':
         orderBy = {
            orders: {
               _count: 'desc',
            },
         }
         break
      case 'most_expensive':
         orderBy = {
            price: 'desc',
         }
         break
      case 'least_expensive':
         orderBy = {
            price: 'asc',
         }
         break

      default:
         orderBy = {
            createdAt: 'desc',
         }
         break
   }

   return orderBy
}
