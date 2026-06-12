import { ProductGrid, ProductSkeletonGrid } from '@/components/native/Product'
import { Heading } from '@/components/native/heading'
import { Separator } from '@/components/native/separator'
import prisma from '@/lib/prisma'
import { isVariableValid } from '@/lib/utils'
import { buildProductWhereInput, getProductOrderBy } from '@persepolis/product-query'
import { Prisma } from '@prisma/client'

import {
   AvailableToggle,
   BrandCombobox,
   CategoriesCombobox,
   SortBy,
} from './components/options'

export default async function Products({ searchParams }) {
   const { sort, isAvailable, brand, category, page = 1 } = searchParams ?? null

   const orderBy = getProductOrderBy<Prisma.ProductOrderByWithRelationInput>(
      sort || 'featured'
   )

   const brands = await prisma.brand.findMany()
   const categories = await prisma.category.findMany()

   const where = buildProductWhereInput<Prisma.ProductWhereInput>({
      isAvailable,
      brand,
      category,
   })

   const products = await prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * 12,
      take: 12,
      include: {
         brand: true,
         categories: true,
      },
   })

   return (
      <>
         <Heading
            title="Products"
            description="Browse our collection of products."
         />
         <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 mb-4">
            <SortBy initialData={sort} />
            <CategoriesCombobox
               initialCategory={category}
               categories={categories}
            />
            <BrandCombobox initialBrand={brand} brands={brands} />
            <AvailableToggle initialData={isAvailable} />
         </div>
         <Separator />
         {isVariableValid(products) ? (
            <ProductGrid products={products} />
         ) : (
            <ProductSkeletonGrid />
         )}
      </>
   )
}
