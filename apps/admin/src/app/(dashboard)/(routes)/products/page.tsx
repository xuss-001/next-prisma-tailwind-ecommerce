import { Button } from '@/components/ui/button'
import { Heading } from '@/components/ui/heading'
import { Separator } from '@/components/ui/separator'
import prisma from '@/lib/prisma'
import { formatter } from '@/lib/utils'
import { buildProductWhereInput, getProductOrderBy } from '@persepolis/product-query'
import { Prisma } from '@prisma/client'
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

   const orderBy = getProductOrderBy<Prisma.ProductOrderByWithRelationInput>(sort)

   const categories = await prisma.category.findMany()

   const where = buildProductWhereInput<Prisma.ProductWhereInput>({
      isAvailable,
      category,
   })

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
