export type ProductSortOption =
   | 'featured'
   | 'most_expensive'
   | 'least_expensive'

export interface ProductFilterParams {
   categoryId?: string
   category?: string
   brandId?: string
   brand?: string
   isFeatured?: boolean | string
   isAvailable?: boolean | string
}

function parseBooleanParam(
   value: boolean | string | undefined
): boolean | undefined {
   if (typeof value === 'boolean') return value
   if (value === 'true') return true
   if (value === 'false') return false
   return undefined
}

export function buildProductWhereInput<T = unknown>(
   params: ProductFilterParams
): T {
   const where: Record<string, any> = {}

   if (params.categoryId || params.category) {
      where.categories = {
         some: {
            ...(params.categoryId && { id: params.categoryId }),
            ...(params.category && {
               title: {
                  contains: params.category,
                  mode: 'insensitive',
               },
            }),
         },
      }
   }

   const isFeatured = parseBooleanParam(params.isFeatured)
   if (isFeatured !== undefined) {
      where.isFeatured = isFeatured
   }

   const isAvailable = parseBooleanParam(params.isAvailable)
   if (isAvailable !== undefined) {
      where.isAvailable = isAvailable
   }

   if (params.brandId) {
      where.brandId = params.brandId
   }

   if (params.brand) {
      where.brand = {
         title: {
            contains: params.brand,
            mode: 'insensitive',
         },
      }
   }

   return where as T
}

export function getProductOrderBy<T = unknown>(
   sort?: string | ProductSortOption
): T {
   switch (sort) {
      case 'featured':
         return {
            orders: {
               _count: 'desc',
            },
         } as T
      case 'most_expensive':
         return { price: 'desc' } as T
      case 'least_expensive':
         return { price: 'asc' } as T
      default:
         return { createdAt: 'desc' } as T
   }
}
