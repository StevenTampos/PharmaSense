export type DiscountType = "none" | "senior" | "pwd";

export type TransactionStatus = "completed" | "void";

export interface Product {
  id: string;
  name: string;
  genericName: string | null;
  brandName: string | null;
  category: string;
  unit: string;
  sellingPrice: number;
  availableStock: number;
  requiresPrescription: boolean;
  isControlled: boolean;
  isBnpc: boolean;
  isMedicine: boolean;
  barcode: string | null;
  status: "active" | "inactive";
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface DiscountInput {
  type: DiscountType;
  idNumber: string;
  purchaseBooklet: string;
  prescriptionPresented: boolean;
  bnpcWeeklyAmountUsed: number;
}

export interface TransactionItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  requiresPrescription: boolean;
  isControlled: boolean;
}

export interface Transaction {
  id: string;
  transactionNumber: string;
  createdAt: string;
  cashierId: string;
  cashierName: string;
  subtotal: number;
  taxAmount: number;
  discountType: DiscountType;
  discountIdNumber: string | null;
  discountAmount: number;
  grandTotal: number;
  receivedAmount: number;
  changeAmount: number;
  customerName: string | null;
  prescriptionPresented: boolean;
  purchaseBookletNumber: string | null;
  status: TransactionStatus;
  items: TransactionItem[];
}

export interface TransactionFilters {
  search: string;
  status: TransactionStatus | "";
  dateFrom: string;
  dateTo: string;
  cashierId: string;
}

export interface VoidPinSetting {
  required: boolean;
}

export interface TransactionPayload {
  items: { productId: string; quantity: number }[];
  discountType: DiscountType;
  discountIdNumber: string | null;
  bnpcWeeklyUsed: number;
  receivedAmount: number;
  customerName: string | null;
  prescriptionPresented: boolean;
  purchaseBookletNumber: string | null;
}

export interface TransactionPreview {
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
}
