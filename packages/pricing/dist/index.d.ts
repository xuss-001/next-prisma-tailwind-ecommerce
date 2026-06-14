export declare const TAX_RATE = 0.09;
export declare function calculateTax(amount: number): number;
export declare function calculateCosts({ cart }: {
    cart: any;
}): {
    total: number;
    discount: number;
    tax: number;
    payable: number;
};
export interface OrderAmountsInput {
    total?: number;
    tax?: number;
    shipping?: number;
    payable?: number;
    discount?: number;
}
export interface OrderAmounts {
    total: number;
    tax: number;
    shipping: number;
    discount: number;
    payable: number;
}
export declare function calculateOrderAmounts(input: OrderAmountsInput): OrderAmounts;
