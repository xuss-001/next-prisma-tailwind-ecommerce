export type ProductSortOption = 'featured' | 'most_expensive' | 'least_expensive';
export interface ProductFilterParams {
    categoryId?: string;
    category?: string;
    brandId?: string;
    brand?: string;
    isFeatured?: boolean | string;
    isAvailable?: boolean | string;
}
export declare function buildProductWhereInput<T = unknown>(params: ProductFilterParams): T;
export declare function getProductOrderBy<T = unknown>(sort?: string | ProductSortOption): T;
