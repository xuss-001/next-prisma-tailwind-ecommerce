"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildProductWhereInput = buildProductWhereInput;
exports.getProductOrderBy = getProductOrderBy;
function parseBooleanParam(value) {
    if (typeof value === 'boolean')
        return value;
    if (value === 'true')
        return true;
    if (value === 'false')
        return false;
    return undefined;
}
function buildProductWhereInput(params) {
    const where = {};
    if (params.categoryId || params.category) {
        where.categories = {
            some: Object.assign(Object.assign({}, (params.categoryId && { id: params.categoryId })), (params.category && {
                title: {
                    contains: params.category,
                    mode: 'insensitive',
                },
            })),
        };
    }
    const isFeatured = parseBooleanParam(params.isFeatured);
    if (isFeatured !== undefined) {
        where.isFeatured = isFeatured;
    }
    const isAvailable = parseBooleanParam(params.isAvailable);
    if (isAvailable !== undefined) {
        where.isAvailable = isAvailable;
    }
    if (params.brandId) {
        where.brandId = params.brandId;
    }
    if (params.brand) {
        where.brand = {
            title: {
                contains: params.brand,
                mode: 'insensitive',
            },
        };
    }
    return where;
}
function getProductOrderBy(sort) {
    switch (sort) {
        case 'featured':
            return {
                orders: {
                    _count: 'desc',
                },
            };
        case 'most_expensive':
            return { price: 'desc' };
        case 'least_expensive':
            return { price: 'asc' };
        default:
            return { createdAt: 'desc' };
    }
}
