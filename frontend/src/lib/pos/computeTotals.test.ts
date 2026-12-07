import { describe, expect, it } from "vitest";
import { computeTotals } from "@/lib/pos/computeTotals";
import type { CartItem, DiscountInput } from "@/types/pos";

const noDiscount: DiscountInput = {
  type: "none",
  idNumber: "",
  purchaseBooklet: "",
  prescriptionPresented: false,
  bnpcWeeklyAmountUsed: 0,
};

function item(
  price: number,
  quantity: number,
  overrides: Partial<CartItem["product"]> = {},
): CartItem {
  return {
    product: {
      id: "product-1",
      name: "Sample",
      genericName: null,
      brandName: null,
      category: "Medicine",
      unit: "tablet",
      sellingPrice: price,
      availableStock: 100,
      requiresPrescription: false,
      isControlled: false,
      isBnpc: false,
      isMedicine: true,
      barcode: null,
      status: "active",
      ...overrides,
    },
    quantity,
  };
}

describe("computeTotals", () => {
  it("adds 12% VAT to a regular sale", () => {
    expect(computeTotals([item(100, 1)], noDiscount)).toEqual({
      subtotal: 100,
      taxAmount: 12,
      discountAmount: 0,
      total: 112,
    });
  });

  it("exempts eligible senior medicine from VAT and applies 20% discount", () => {
    const discount = { ...noDiscount, type: "senior" as const, idNumber: "SC-100" };
    expect(computeTotals([item(100, 1)], discount)).toEqual({
      subtotal: 100,
      taxAmount: 0,
      discountAmount: 20,
      total: 80,
    });
  });

  it("prices excess supply at regular price and caps BNPC weekly discount", () => {
    const mixedItems = [item(10, 8), item(100, 1, { isBnpc: true, isMedicine: false })];
    const discount = {
      ...noDiscount,
      type: "senior" as const,
      idNumber: "SC-100",
      bnpcWeeklyAmountUsed: 2490,
    };

    expect(computeTotals(mixedItems, discount)).toEqual({
      subtotal: 180,
      taxAmount: 13.2,
      discountAmount: 14.5,
      total: 178.7,
    });
  });

  it("does not discount PWD medicine without a prescription", () => {
    const discount = { ...noDiscount, type: "pwd" as const, idNumber: "PWD-100" };
    expect(computeTotals([item(100, 1)], discount)).toEqual({
      subtotal: 100,
      taxAmount: 12,
      discountAmount: 0,
      total: 112,
    });
  });
});
