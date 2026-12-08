import type { CartItem, DiscountInput, DiscountType } from "@/types/pos";

export const VAT_RATE = 0.12;
const SENIOR_PWD_DISCOUNT_RATE = 0.2;
const BNPC_DISCOUNT_RATE = 0.05;
const BNPC_WEEKLY_DISCOUNT_CAP = 125;
const BNPC_WEEKLY_ELIGIBLE_SPEND_CAP = 2500;
const RX_ELIGIBLE_SUPPLY = 30;
const OTC_ELIGIBLE_SUPPLY = 7;

export interface PosTotals {
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
}

interface ItemTotals {
  taxAmount: number;
  discountAmount: number;
}

function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function getMedicineDiscount(
  quantity: number,
  unitPrice: number,
  discountType: DiscountType,
  prescriptionPresented: boolean,
  requiresPrescription: boolean,
): ItemTotals {
  if (discountType === "none" || (discountType === "pwd" && !prescriptionPresented)) {
    return { taxAmount: roundMoney(quantity * unitPrice * VAT_RATE), discountAmount: 0 };
  }

  const eligibleSupply = requiresPrescription ? RX_ELIGIBLE_SUPPLY : OTC_ELIGIBLE_SUPPLY;
  const eligibleQuantity = Math.min(quantity, eligibleSupply);
  const regularQuantity = quantity - eligibleQuantity;

  return {
    taxAmount: roundMoney(regularQuantity * unitPrice * VAT_RATE),
    discountAmount: roundMoney(eligibleQuantity * unitPrice * SENIOR_PWD_DISCOUNT_RATE),
  };
}

function getItemTotals(
  item: CartItem,
  discount: DiscountInput,
  bnpcDiscountRemaining: number,
  prescriptionPresented: boolean,
): ItemTotals {
  const { product, quantity } = item;
  const itemSubtotal = quantity * product.sellingPrice;

  if (product.isBnpc && discount.type !== "none" && discount.idNumber.trim().length > 0) {
    return {
      taxAmount: roundMoney(itemSubtotal * VAT_RATE),
      discountAmount: roundMoney(
        Math.min(itemSubtotal * BNPC_DISCOUNT_RATE, bnpcDiscountRemaining),
      ),
    };
  }

  if (product.isMedicine && (discount.type === "senior" || discount.type === "pwd")) {
    if (!discount.idNumber.trim()) {
      return { taxAmount: roundMoney(itemSubtotal * VAT_RATE), discountAmount: 0 };
    }
    return getMedicineDiscount(
      quantity,
      product.sellingPrice,
      discount.type,
      prescriptionPresented,
      product.requiresPrescription,
    );
  }

  return { taxAmount: roundMoney(itemSubtotal * VAT_RATE), discountAmount: 0 };
}

/**
 * Calculates display-only VAT and discount totals; the backend remains the source of truth.
 *
 * @param items - Cart items to total.
 * @param discount - Selected discount and weekly BNPC usage.
 * @param prescriptionPresented - Effective prescription verification for PWD totals.
 * @returns Rounded subtotal, VAT, discount, and total.
 */
export function computeTotals(
  items: readonly CartItem[],
  discount: DiscountInput,
  prescriptionPresented: boolean = discount.prescriptionPresented,
): PosTotals {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.product.sellingPrice * item.quantity, 0),
  );
  let bnpcDiscountRemaining = Math.max(
    0,
    Math.min(
      BNPC_WEEKLY_DISCOUNT_CAP,
      (BNPC_WEEKLY_ELIGIBLE_SPEND_CAP - Math.max(discount.bnpcWeeklyAmountUsed, 0)) *
        BNPC_DISCOUNT_RATE,
    ),
  );
  let taxAmount = 0;
  let discountAmount = 0;

  for (const item of items) {
    const itemTotals = getItemTotals(item, discount, bnpcDiscountRemaining, prescriptionPresented);
    taxAmount += itemTotals.taxAmount;
    discountAmount += itemTotals.discountAmount;
    if (item.product.isBnpc) {
      bnpcDiscountRemaining = Math.max(0, bnpcDiscountRemaining - itemTotals.discountAmount);
    }
  }

  taxAmount = roundMoney(taxAmount);
  discountAmount = roundMoney(discountAmount);

  return {
    subtotal,
    taxAmount,
    discountAmount,
    total: roundMoney(Math.max(0, subtotal + taxAmount - discountAmount)),
  };
}
