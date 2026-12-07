import { describe, expect, it } from "vitest";
import { validateDiscount, validatePaymentAmount, validateQuantity } from "@/lib/pos/validators";

describe("POS validators", () => {
  it("rejects non-integer, non-positive, and over-stock quantities", () => {
    expect(validateQuantity("2.5", 10).isValid).toBe(false);
    expect(validateQuantity("-1", 10).isValid).toBe(false);
    expect(validateQuantity("11", 10).isValid).toBe(false);
    expect(validateQuantity("2", 10).isValid).toBe(true);
  });

  it("rejects empty, invalid, negative, and insufficient payment amounts", () => {
    expect(validatePaymentAmount("", 10).isValid).toBe(false);
    expect(validatePaymentAmount("abc", 10).isValid).toBe(false);
    expect(validatePaymentAmount("-1", 10).isValid).toBe(false);
    expect(validatePaymentAmount("9.99", 10).isValid).toBe(false);
    expect(validatePaymentAmount("10", 10).isValid).toBe(true);
  });

  it("requires a discount ID whenever a discount type is selected", () => {
    expect(
      validateDiscount({
        type: "senior",
        idNumber: " ",
        purchaseBooklet: "",
        prescriptionPresented: false,
        bnpcWeeklyAmountUsed: 0,
      }).isValid,
    ).toBe(false);
  });
});
