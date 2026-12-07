import type { DiscountInput, TransactionPayload } from "@/types/pos";

export interface ValidationResult {
  isValid: boolean;
  message: string | null;
}

/**
 * Validates a cart quantity against numeric, positive-integer, and stock requirements.
 *
 * @param quantity - User-entered quantity.
 * @param availableStock - Quantity currently available.
 * @returns Validation state and a user-facing error when invalid.
 */
export function validateQuantity(quantity: string, availableStock: number): ValidationResult {
  if (!/^\d+$/.test(quantity)) {
    return { isValid: false, message: "Enter a whole-number quantity." };
  }

  const parsedQuantity = Number(quantity);
  if (parsedQuantity <= 0) {
    return { isValid: false, message: "Quantity must be greater than zero." };
  }

  if (parsedQuantity > availableStock) {
    return { isValid: false, message: "Quantity cannot exceed available stock." };
  }

  return { isValid: true, message: null };
}

/**
 * Validates an amount received against an order total.
 *
 * @param amount - User-entered payment amount.
 * @param total - Amount due.
 * @returns Validation state and a user-facing error when invalid.
 */
export function validatePaymentAmount(amount: string, total: number): ValidationResult {
  if (!amount.trim()) {
    return { isValid: false, message: "Amount received is required." };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(amount.trim()) || Number(amount) < 0) {
    return { isValid: false, message: "Enter a valid non-negative payment amount." };
  }

  if (Number(amount) < total) {
    return { isValid: false, message: "Payment amount is below the total due." };
  }

  return { isValid: true, message: null };
}

/**
 * Checks required identification fields for a senior citizen or PWD discount.
 *
 * @param discount - Discount form values.
 * @returns Validation state and a user-facing error when invalid.
 */
export function validateDiscount(discount: DiscountInput): ValidationResult {
  if (discount.type !== "none" && !discount.idNumber.trim()) {
    return { isValid: false, message: "ID number is required for this discount." };
  }

  if (discount.type === "pwd" && !discount.prescriptionPresented) {
    return {
      isValid: true,
      message: "PWD medicine discount requires a prescription; other items remain regular price.",
    };
  }

  return { isValid: true, message: null };
}

/**
 * Validates that a transaction payload contains payable items and a valid received amount.
 *
 * @param payload - Proposed transaction request.
 * @param total - Calculated amount due.
 * @returns Validation state and a user-facing error when invalid.
 */
export function validateTransactionPayload(
  payload: TransactionPayload,
  total: number,
): ValidationResult {
  if (payload.items.length === 0) {
    return { isValid: false, message: "Add at least one item before payment." };
  }

  return validatePaymentAmount(String(payload.receivedAmount), total);
}
