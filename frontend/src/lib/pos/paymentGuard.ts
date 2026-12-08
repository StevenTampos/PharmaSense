import { validateDiscount } from "@/lib/pos/validators";
import type { CartItem, DiscountInput } from "@/types/pos";

export type PaymentBlockReason = "empty-cart" | "prescription-unverified" | "invalid-discount";

/**
 * Determines whether the current cart is missing a prerequisite for payment.
 *
 * @param items - Items in the cart.
 * @param discount - Selected discount details.
 * @param isPrescriptionVerified - Whether the prescription was verified.
 * @returns The reason payment is blocked, or null when payment may proceed.
 */
export function getPaymentBlockReason(
  items: readonly CartItem[],
  discount: DiscountInput,
  isPrescriptionVerified: boolean,
): PaymentBlockReason | null {
  if (items.length === 0) {
    return "empty-cart";
  }

  if (items.some((item) => item.product.requiresPrescription) && !isPrescriptionVerified) {
    return "prescription-unverified";
  }

  if (!validateDiscount(discount).isValid) {
    return "invalid-discount";
  }

  return null;
}
