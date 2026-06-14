export const TAX_RATE = 0.09

export function calculateTax(amount: number): number {
   return parseFloat((amount * TAX_RATE).toFixed(2))
}

export function calculateCosts({ cart }: { cart: any }) {
   const total =
      cart?.items
         ?.map((item: any) => item?.product?.price * item?.count)
         .reduce((prev: number, curr: number) => prev + curr, 0) || 0

   const discount =
      cart?.items
         ?.map((item: any) => item?.product?.discount * item?.count)
         .reduce((prev: number, curr: number) => prev + curr, 0) || 0

   const afterDiscount = total - discount

   const tax = calculateTax(afterDiscount)

   const payable = parseFloat((afterDiscount + tax).toFixed(2))

   return {
      total: parseFloat(total.toFixed(2)),
      discount: parseFloat(discount.toFixed(2)),
      tax,
      payable,
   }
}

export interface OrderAmountsInput {
   total?: number
   tax?: number
   shipping?: number
   payable?: number
   discount?: number
}

export interface OrderAmounts {
   total: number
   tax: number
   shipping: number
   discount: number
   payable: number
}

export function calculateOrderAmounts(
   input: OrderAmountsInput
): OrderAmounts {
   const shipping = input.shipping ?? 0
   const discount = input.discount ?? 0
   const payable = input.payable ?? 0

   if (input.total !== undefined && input.tax !== undefined) {
      return {
         total: input.total,
         tax: input.tax,
         shipping,
         discount,
         payable,
      }
   }

   const afterDiscount = payable > 0 ? payable / (1 + TAX_RATE) : 0
   const tax = calculateTax(afterDiscount)
   const total = parseFloat((afterDiscount + discount).toFixed(2))

   return {
      total,
      tax,
      shipping,
      discount,
      payable,
   }
}
