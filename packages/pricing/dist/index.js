"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TAX_RATE = void 0;
exports.calculateTax = calculateTax;
exports.calculateCosts = calculateCosts;
exports.calculateOrderAmounts = calculateOrderAmounts;
exports.TAX_RATE = 0.09;
function calculateTax(amount) {
    return parseFloat((amount * exports.TAX_RATE).toFixed(2));
}
function calculateCosts({ cart }) {
    var _a, _b;
    const total = ((_a = cart === null || cart === void 0 ? void 0 : cart.items) === null || _a === void 0 ? void 0 : _a.map((item) => { var _a; return ((_a = item === null || item === void 0 ? void 0 : item.product) === null || _a === void 0 ? void 0 : _a.price) * (item === null || item === void 0 ? void 0 : item.count); }).reduce((prev, curr) => prev + curr, 0)) || 0;
    const discount = ((_b = cart === null || cart === void 0 ? void 0 : cart.items) === null || _b === void 0 ? void 0 : _b.map((item) => { var _a; return ((_a = item === null || item === void 0 ? void 0 : item.product) === null || _a === void 0 ? void 0 : _a.discount) * (item === null || item === void 0 ? void 0 : item.count); }).reduce((prev, curr) => prev + curr, 0)) || 0;
    const afterDiscount = total - discount;
    const tax = calculateTax(afterDiscount);
    const payable = parseFloat((afterDiscount + tax).toFixed(2));
    return {
        total: parseFloat(total.toFixed(2)),
        discount: parseFloat(discount.toFixed(2)),
        tax,
        payable,
    };
}
function calculateOrderAmounts(input) {
    var _a, _b, _c;
    const shipping = (_a = input.shipping) !== null && _a !== void 0 ? _a : 0;
    const discount = (_b = input.discount) !== null && _b !== void 0 ? _b : 0;
    const payable = (_c = input.payable) !== null && _c !== void 0 ? _c : 0;
    if (input.total !== undefined && input.tax !== undefined) {
        return {
            total: input.total,
            tax: input.tax,
            shipping,
            discount,
            payable,
        };
    }
    const afterDiscount = payable > 0 ? payable / (1 + exports.TAX_RATE) : 0;
    const tax = calculateTax(afterDiscount);
    const total = parseFloat((afterDiscount + discount).toFixed(2));
    return {
        total,
        tax,
        shipping,
        discount,
        payable,
    };
}
