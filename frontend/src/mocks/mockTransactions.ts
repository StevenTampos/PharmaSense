import { MOCK_PRODUCTS } from "@/mocks/mockProducts";
import type { Transaction, TransactionItem } from "@/types/pos";

const CASHIERS = [
  { id: "mock-account-003", name: "Jordan Hayes" },
  { id: "mock-account-005", name: "Riley Parker" },
] as const;

const SALE_ITEMS = [
  { productIndex: 0, quantity: 12 },
  { productIndex: 1, quantity: 3 },
  { productIndex: 3, quantity: 4 },
  { productIndex: 4, quantity: 2 },
  { productIndex: 8, quantity: 1 },
  { productIndex: 9, quantity: 2 },
  { productIndex: 11, quantity: 1 },
  { productIndex: 12, quantity: 1 },
] as const;

function createTransaction(index: number): Transaction {
  const productSelection = SALE_ITEMS[index % SALE_ITEMS.length];
  const product = MOCK_PRODUCTS[productSelection.productIndex];
  const cashier = CASHIERS[index % CASHIERS.length];
  const quantity = productSelection.quantity + (index % 3);
  const subtotal = product.sellingPrice * quantity;
  const transactionItem: TransactionItem = {
    productId: product.id,
    name: product.name,
    quantity,
    unitPrice: product.sellingPrice,
    subtotal,
    requiresPrescription: product.requiresPrescription,
    isControlled: product.isControlled,
  };
  const isVoid = index === 4 || index === 11 || index === 17;
  const createdAt = new Date(Date.now() - index * 6 * 60 * 60 * 1000).toISOString();
  const taxAmount = Math.round(subtotal * 0.12 * 100) / 100;
  const grandTotal = Math.round((subtotal + taxAmount) * 100) / 100;

  return {
    id: `mock-transaction-${String(index + 1).padStart(3, "0")}`,
    transactionNumber: `POS-${String(1001 + index).padStart(6, "0")}`,
    createdAt,
    cashierId: cashier.id,
    cashierName: cashier.name,
    subtotal,
    taxAmount,
    discountType: "none",
    discountIdNumber: null,
    discountAmount: 0,
    grandTotal,
    receivedAmount: Math.ceil(grandTotal / 100) * 100,
    changeAmount: Math.ceil(grandTotal / 100) * 100 - grandTotal,
    customerName: index % 4 === 0 ? "Walk-in customer" : null,
    prescriptionPresented: product.requiresPrescription,
    purchaseBookletNumber: null,
    status: isVoid ? "void" : "completed",
    items: [transactionItem],
  };
}

export const MOCK_TRANSACTIONS: readonly Transaction[] = Array.from({ length: 20 }, (_, index) =>
  createTransaction(index),
);
