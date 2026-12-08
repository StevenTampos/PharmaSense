import { describe, expect, it } from "vitest";
import { getPaymentBlockReason } from "@/lib/pos/paymentGuard";
import type { CartItem, DiscountInput } from "@/types/pos";

const noDiscount: DiscountInput = {
  type: "none",
  idNumber: "",
  purchaseBooklet: "",
  prescriptionPresented: false,
  bnpcWeeklyAmountUsed: 0,
};

function item(name: string, requiresPrescription: boolean): CartItem {
  return {
    product: {
      id: name,
      name,
      genericName: null,
      brandName: null,
      category: "Medicine",
      unit: "tablet",
      sellingPrice: 10,
      availableStock: 100,
      requiresPrescription,
      isControlled: false,
      isBnpc: false,
      isMedicine: true,
      barcode: null,
      status: "active",
    },
    quantity: 1,
  };
}

describe("getPaymentBlockReason", () => {
  it("blocks an empty cart", () => {
    expect(getPaymentBlockReason([], noDiscount, false)).toBe("empty-cart");
  });

  it("blocks a prescription-required item until verification", () => {
    expect(getPaymentBlockReason([item("Amoxicillin", true)], noDiscount, false)).toBe(
      "prescription-unverified",
    );
  });

  it("does not treat a presented prescription as verified", () => {
    const discount = { ...noDiscount, prescriptionPresented: true };
    expect(getPaymentBlockReason([item("Amoxicillin", true)], discount, false)).toBe(
      "prescription-unverified",
    );
  });

  it("allows a prescription-required item after verification", () => {
    expect(getPaymentBlockReason([item("Amoxicillin", true)], noDiscount, true)).toBeNull();
  });

  it("blocks senior and PWD discounts with a blank ID", () => {
    for (const type of ["senior", "pwd"] as const) {
      expect(getPaymentBlockReason([item("Medicine", false)], { ...noDiscount, type }, false)).toBe(
        "invalid-discount",
      );
    }
  });

  it("allows a valid discount", () => {
    const seniorDiscount = { ...noDiscount, type: "senior" as const, idNumber: "SC-100" };
    expect(getPaymentBlockReason([item("Medicine", false)], seniorDiscount, false)).toBeNull();
  });

  it("requires re-verification when another prescription item is added", () => {
    const amoxicillin = item("Amoxicillin", true);
    const losartan = item("Losartan", true);

    expect(getPaymentBlockReason([amoxicillin], noDiscount, true)).toBeNull();
    expect(getPaymentBlockReason([amoxicillin, losartan], noDiscount, false)).toBe(
      "prescription-unverified",
    );
  });
});
