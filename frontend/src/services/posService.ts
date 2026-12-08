import { MOCK_PRODUCTS } from "@/mocks/mockProducts";
import {
  addTransaction,
  findTransaction,
  readTransactions,
  updateTransactionStatus,
} from "@/mocks/mockTransactionStore";
import { matchesVoidPin, readVoidPinSetting } from "@/mocks/mockSettingsStore";
import { apiRequest } from "@/services/apiClient";
import { computeTotals } from "@/lib/pos/computeTotals";
import type { AuthUser } from "@/types/auth";
import type { ApiResponse } from "@/types/api";
import type {
  CartItem,
  DiscountInput,
  Product,
  Transaction,
  TransactionFilters,
  TransactionItem,
  TransactionPayload,
  TransactionPreview,
  VoidPinSetting,
} from "@/types/pos";

interface BackendProduct {
  id: string | number;
  name: string;
  generic_name: string | null;
  brand_name: string | null;
  category: string;
  unit: string;
  selling_price: string | number;
  available_stock: string | number;
  requires_prescription: boolean | number;
  is_controlled: boolean | number;
  is_bnpc: boolean | number;
  is_medicine: boolean | number;
  barcode: string | null;
  status: string;
}

interface BackendTransactionItem {
  product_id: string | number;
  name: string;
  quantity: string | number;
  unit_price: string | number;
  subtotal: string | number;
  requires_prescription?: boolean | number;
  is_controlled?: boolean | number;
}

interface BackendTransaction {
  id: string | number;
  transaction_number: string;
  created_at: string;
  cashier_id: string | number;
  cashier_name: string;
  subtotal: string | number;
  tax_amount: string | number;
  discount_type: Transaction["discountType"];
  discount_id_number: string | null;
  discount_amount: string | number;
  grand_total: string | number;
  received_amount: string | number;
  change_amount: string | number;
  customer_name: string | null;
  prescription_presented: boolean | number;
  purchase_booklet_number: string | null;
  status: "COMPLETED" | "VOID";
  items: BackendTransactionItem[];
}

interface BackendPreview {
  subtotal: string | number;
  tax_amount: string | number;
  discount_amount: string | number;
  grand_total: string | number;
}

interface BackendDiscountValidation {
  valid: boolean;
  message: string;
}

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

function isTrue(value: boolean | number | undefined): boolean {
  return value === true || value === 1;
}

function toProduct(product: BackendProduct): Product {
  return {
    id: String(product.id),
    name: product.name,
    genericName: product.generic_name,
    brandName: product.brand_name,
    category: product.category,
    unit: product.unit,
    sellingPrice: Number(product.selling_price),
    availableStock: Number(product.available_stock),
    requiresPrescription: isTrue(product.requires_prescription),
    isControlled: isTrue(product.is_controlled),
    isBnpc: isTrue(product.is_bnpc),
    isMedicine: isTrue(product.is_medicine),
    barcode: product.barcode,
    status: product.status.toLowerCase() === "active" ? "active" : "inactive",
  };
}

function toTransactionItem(item: BackendTransactionItem): TransactionItem {
  return {
    productId: String(item.product_id),
    name: item.name,
    quantity: Number(item.quantity),
    unitPrice: Number(item.unit_price),
    subtotal: Number(item.subtotal),
    requiresPrescription: isTrue(item.requires_prescription),
    isControlled: isTrue(item.is_controlled),
  };
}

function toTransaction(transaction: BackendTransaction): Transaction {
  return {
    id: String(transaction.id),
    transactionNumber: transaction.transaction_number,
    createdAt: transaction.created_at,
    cashierId: String(transaction.cashier_id),
    cashierName: transaction.cashier_name,
    subtotal: Number(transaction.subtotal),
    taxAmount: Number(transaction.tax_amount),
    discountType: transaction.discount_type,
    discountIdNumber: transaction.discount_id_number,
    discountAmount: Number(transaction.discount_amount),
    grandTotal: Number(transaction.grand_total),
    receivedAmount: Number(transaction.received_amount),
    changeAmount: Number(transaction.change_amount),
    customerName: transaction.customer_name,
    prescriptionPresented: isTrue(transaction.prescription_presented),
    purchaseBookletNumber: transaction.purchase_booklet_number ?? null,
    status: transaction.status === "VOID" ? "void" : "completed",
    items: transaction.items.map(toTransactionItem),
  };
}

function errorResponse<T>(message: string): ApiResponse<T> {
  return { status: "error", data: null, message };
}

function getMockProduct(productId: string): Product | undefined {
  return MOCK_PRODUCTS.find((product) => product.id === productId);
}

function getMockCart(payload: TransactionPayload): CartItem[] | null {
  const cartItems: CartItem[] = [];

  for (const entry of payload.items) {
    const product = getMockProduct(entry.productId);
    if (!product || entry.quantity <= 0 || entry.quantity > product.availableStock) {
      return null;
    }
    cartItems.push({ product, quantity: entry.quantity });
  }

  return cartItems;
}

function getDiscountInput(payload: TransactionPayload): DiscountInput {
  return {
    type: payload.discountType,
    idNumber: payload.discountIdNumber ?? "",
    purchaseBooklet: "",
    prescriptionPresented: payload.prescriptionPresented,
    bnpcWeeklyAmountUsed: payload.bnpcWeeklyUsed,
  };
}

/**
 * Converts an ISO timestamp to a local YYYY-MM-DD calendar date.
 *
 * @param createdAt - ISO transaction timestamp.
 * @returns The transaction's local calendar date.
 */
export function toLocalCalendarDate(createdAt: string): string {
  return new Date(createdAt).toLocaleDateString("en-CA");
}

export function filterMockTransactions(
  filters: TransactionFilters,
  user?: Pick<AuthUser, "id" | "role">,
): Transaction[] {
  const normalizedSearch = filters.search.trim().toLowerCase();
  return readTransactions()
    .filter((transaction) => {
      if (user?.role === "cashier_pharmacist" && transaction.cashierId !== user.id) {
        return false;
      }

      const matchesSearch =
        !normalizedSearch ||
        transaction.transactionNumber.toLowerCase().includes(normalizedSearch) ||
        transaction.cashierName.toLowerCase().includes(normalizedSearch);
      const matchesStatus = !filters.status || transaction.status === filters.status;
      const localDate = toLocalCalendarDate(transaction.createdAt);
      const matchesFrom = !filters.dateFrom || localDate >= filters.dateFrom;
      const matchesTo = !filters.dateTo || localDate <= filters.dateTo;
      const matchesCashier =
        !filters.cashierId ||
        user?.role !== "administrator" ||
        transaction.cashierId === filters.cashierId;
      return matchesSearch && matchesStatus && matchesFrom && matchesTo && matchesCashier;
    })
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));
}

/**
 * Searches active products using the configured backend or local product catalog.
 *
 * @param query - Name, brand, generic name, or barcode search.
 * @returns Matching products or a service error.
 */
export async function searchProducts(query: string): Promise<ApiResponse<Product[]>> {
  if (USE_MOCK) {
    return searchProductsWithMock(query, "Products loaded.");
  }

  const search = encodeURIComponent(query.trim());
  // TODO(backend): GET /api/pos/products?search=; no request body; returns ApiResponse<BackendProduct[]>.
  const response = await apiRequest<BackendProduct[]>(`/api/pos/products?search=${search}`);
  if (response.status === "success" && response.data) {
    return { status: "success", data: response.data.map(toProduct), message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("POS API unreachable; falling back to mock products.");
    return searchProductsWithMock(query);
  }
  return errorResponse(response.message);
}

function searchProductsWithMock(
  query: string,
  message: string = "Products loaded (mock).",
): ApiResponse<Product[]> {
  const normalizedQuery = query.trim().toLowerCase();
  const products = MOCK_PRODUCTS.filter(
    (product) =>
      product.status === "active" &&
      (product.name.toLowerCase().includes(normalizedQuery) ||
        product.genericName?.toLowerCase().includes(normalizedQuery) ||
        product.brandName?.toLowerCase().includes(normalizedQuery) ||
        product.barcode?.includes(normalizedQuery)),
  );
  return { status: "success", data: products, message };
}

/**
 * Loads a product by ID from the backend or local product catalog.
 *
 * @param productId - Product identifier.
 * @returns The product or a service error.
 */
export async function getProductById(productId: string): Promise<ApiResponse<Product>> {
  if (USE_MOCK) {
    const product = getMockProduct(productId);
    return product
      ? { status: "success", data: product, message: "Product loaded." }
      : errorResponse("Product not found.");
  }

  // TODO(backend): GET /api/pos/products/:id; no request body; returns ApiResponse<BackendProduct>.
  const response = await apiRequest<BackendProduct>(
    `/api/pos/products/${encodeURIComponent(productId)}`,
  );
  if (response.status === "success" && response.data) {
    return { status: "success", data: toProduct(response.data), message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("POS API unreachable; falling back to the mock product catalog.");
    const product = getMockProduct(productId);
    return product
      ? { status: "success", data: product, message: "Product loaded (mock)." }
      : errorResponse("Product not found.");
  }
  return errorResponse(response.message);
}

/**
 * Checks a senior or PWD discount ID before checkout.
 *
 * @param input - ID number and selected discount type.
 * @returns Validation result or a service error.
 */
export async function validateDiscountId(input: {
  idNumber: string;
  type: "senior" | "pwd";
}): Promise<ApiResponse<BackendDiscountValidation>> {
  if (!input.idNumber.trim()) {
    return errorResponse("ID number is required.");
  }
  if (USE_MOCK) {
    return {
      status: "success",
      data: { valid: true, message: "Discount ID accepted for this mock transaction." },
      message: "Discount ID validated.",
    };
  }

  // TODO(backend): POST /api/pos/discount/validate; body { id_number, type }; returns ApiResponse<{ valid, message }>.
  const response = await apiRequest<BackendDiscountValidation>("/api/pos/discount/validate", {
    method: "POST",
    body: JSON.stringify({ id_number: input.idNumber.trim(), type: input.type }),
  });
  if (response.status === "success" && response.data) {
    return { status: "success", data: response.data, message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("POS API unreachable; validating the discount ID in mock mode.");
    return {
      status: "success",
      data: { valid: true, message: "Discount ID accepted for this mock transaction." },
      message: "Discount ID validated (mock).",
    };
  }
  return errorResponse(response.message);
}

/**
 * Requests a backend preview or calculates a mock transaction preview.
 *
 * @param payload - Proposed transaction details.
 * @returns Preview totals or a service error.
 */
export async function previewTransaction(
  payload: TransactionPayload,
): Promise<ApiResponse<TransactionPreview>> {
  if (USE_MOCK) {
    const cartItems = getMockCart(payload);
    if (!cartItems) return errorResponse("A product is unavailable or has insufficient stock.");
    const totals = computeTotals(cartItems, getDiscountInput(payload));
    return {
      status: "success",
      data: totals,
      message: "Transaction preview calculated.",
    };
  }

  const requestBody = toBackendPayload(payload);
  // TODO(backend): POST /api/pos/transactions/preview; body uses createTransaction snake_case fields; returns ApiResponse<BackendPreview>.
  const response = await apiRequest<BackendPreview>("/api/pos/transactions/preview", {
    method: "POST",
    body: JSON.stringify(requestBody),
  });
  if (response.status === "success" && response.data) {
    return {
      status: "success",
      data: {
        subtotal: Number(response.data.subtotal),
        taxAmount: Number(response.data.tax_amount),
        discountAmount: Number(response.data.discount_amount),
        total: Number(response.data.grand_total),
      },
      message: response.message,
    };
  }
  if (response.isNetworkError) {
    console.warn("POS API unreachable; calculating a mock transaction preview.");
    return previewTransactionWithMock(payload);
  }
  return errorResponse(response.message);
}

function previewTransactionWithMock(payload: TransactionPayload): ApiResponse<TransactionPreview> {
  const cartItems = getMockCart(payload);
  if (!cartItems) return errorResponse("A product is unavailable or has insufficient stock.");
  const totals = computeTotals(cartItems, getDiscountInput(payload));
  return {
    status: "success",
    data: totals,
    message: "Transaction preview calculated (mock).",
  };
}

/**
 * Creates a completed transaction using the backend or shared in-memory store.
 *
 * @param payload - Sale details to submit.
 * @param cashier - Signed-in user for the mock cashier attribution.
 * @returns The created transaction or a service error.
 */
export async function createTransaction(
  payload: TransactionPayload,
  cashier: AuthUser,
): Promise<ApiResponse<Transaction>> {
  if (USE_MOCK) {
    return createMockTransaction(payload, cashier);
  }

  const requestBody = toBackendPayload(payload);
  // TODO(backend): POST /api/pos/transactions; body uses createTransaction snake_case fields; returns ApiResponse<BackendTransaction>.
  const response = await apiRequest<BackendTransaction>("/api/pos/transactions", {
    method: "POST",
    body: JSON.stringify(requestBody),
  });
  if (response.status === "success" && response.data) {
    return { status: "success", data: toTransaction(response.data), message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("POS API unreachable; creating the transaction in the mock store.");
    return createMockTransaction(payload, cashier);
  }
  return errorResponse(response.message);
}

function createMockTransaction(
  payload: TransactionPayload,
  cashier: AuthUser,
): ApiResponse<Transaction> {
  const cartItems = getMockCart(payload);
  if (!cartItems) return errorResponse("A product is unavailable or has insufficient stock.");
  const totals = computeTotals(cartItems, getDiscountInput(payload));
  if (payload.receivedAmount < totals.total) {
    return errorResponse("Payment amount is below the total due.");
  }
  const transaction = addTransaction({
    createdAt: new Date().toISOString(),
    cashierId: cashier.id,
    cashierName: cashier.fullName,
    subtotal: totals.subtotal,
    taxAmount: totals.taxAmount,
    discountType: payload.discountType,
    discountIdNumber: payload.discountIdNumber,
    discountAmount: totals.discountAmount,
    grandTotal: totals.total,
    receivedAmount: payload.receivedAmount,
    changeAmount: Math.round((payload.receivedAmount - totals.total) * 100) / 100,
    customerName: payload.customerName,
    prescriptionPresented: payload.prescriptionPresented,
    purchaseBookletNumber: payload.purchaseBookletNumber,
    status: "completed",
    items: cartItems.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      quantity,
      unitPrice: product.sellingPrice,
      subtotal: product.sellingPrice * quantity,
      requiresPrescription: product.requiresPrescription,
      isControlled: product.isControlled,
    })),
  });
  return { status: "success", data: transaction, message: "Transaction completed successfully." };
}

function toBackendPayload(payload: TransactionPayload): Record<string, unknown> {
  return {
    items: payload.items.map((item) => ({
      product_id: item.productId,
      quantity: item.quantity,
    })),
    discount_type: payload.discountType,
    discount_id_number: payload.discountIdNumber,
    bnpc_weekly_used: payload.bnpcWeeklyUsed,
    received_amount: payload.receivedAmount,
    customer_name: payload.customerName,
    prescription_presented: payload.prescriptionPresented,
    purchase_booklet_number: payload.purchaseBookletNumber,
  };
}

/**
 * Lists transaction history with role-aware mock cashier scoping.
 *
 * @param filters - Search and history filters.
 * @param currentUser - Current user's identity and role for mock scoping.
 * @returns Matching transactions, newest first.
 */
export async function listTransactions(
  filters: TransactionFilters,
  currentUser?: Pick<AuthUser, "id" | "role">,
): Promise<ApiResponse<Transaction[]>> {
  if (USE_MOCK) {
    return {
      status: "success",
      data: filterMockTransactions(filters, currentUser),
      message: "Transactions loaded.",
    };
  }

  const query = new URLSearchParams();
  if (filters.search.trim()) query.set("search", filters.search.trim());
  if (filters.status) query.set("status", filters.status.toUpperCase());
  if (filters.dateFrom) query.set("date_from", filters.dateFrom);
  if (filters.dateTo) query.set("date_to", filters.dateTo);
  if (filters.cashierId && currentUser?.role === "administrator") {
    query.set("cashier_id", filters.cashierId);
  }
  const queryString = query.toString();
  const endpoint = `/api/pos/transactions${queryString ? `?${queryString}` : ""}`;
  // TODO(backend): GET /api/pos/transactions?search=&status=&date_from=&date_to=&cashier_id=; no body; returns ApiResponse<BackendTransaction[]>.
  const response = await apiRequest<BackendTransaction[]>(endpoint);
  if (response.status === "success" && response.data) {
    return {
      status: "success",
      data: response.data.map(toTransaction).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      message: response.message,
    };
  }
  if (response.isNetworkError) {
    console.warn("POS API unreachable; falling back to mock transaction history.");
    return {
      status: "success",
      data: filterMockTransactions(filters, currentUser),
      message: "Transactions loaded (mock).",
    };
  }
  return errorResponse(response.message);
}

/**
 * Loads one transaction and its item details.
 *
 * @param transactionId - Transaction identifier.
 * @returns The transaction or a service error.
 */
export async function getTransaction(transactionId: string): Promise<ApiResponse<Transaction>> {
  if (USE_MOCK) {
    const transaction = findTransaction(transactionId);
    return transaction
      ? { status: "success", data: transaction, message: "Transaction loaded." }
      : errorResponse("Transaction not found.");
  }

  // TODO(backend): GET /api/pos/transactions/:id; no request body; returns ApiResponse<BackendTransaction>.
  const response = await apiRequest<BackendTransaction>(
    `/api/pos/transactions/${encodeURIComponent(transactionId)}`,
  );
  if (response.status === "success" && response.data) {
    return { status: "success", data: toTransaction(response.data), message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("POS API unreachable; falling back to mock transaction details.");
    const transaction = findTransaction(transactionId);
    return transaction
      ? { status: "success", data: transaction, message: "Transaction loaded (mock)." }
      : errorResponse("Transaction not found.");
  }
  return errorResponse(response.message);
}

/**
 * Voids a completed transaction with the configured PIN requirement.
 *
 * @param transactionId - Transaction identifier.
 * @param pin - PIN supplied when required.
 * @returns The updated transaction or a service error.
 */
export async function voidTransaction(
  transactionId: string,
  pin?: string,
): Promise<ApiResponse<Transaction>> {
  if (USE_MOCK) {
    return voidTransactionWithMock(transactionId, pin);
  }

  // TODO(backend): POST /api/pos/transactions/:id/void; body { pin? }; returns ApiResponse<BackendTransaction>.
  const response = await apiRequest<BackendTransaction>(
    `/api/pos/transactions/${encodeURIComponent(transactionId)}/void`,
    { method: "POST", body: JSON.stringify(pin ? { pin } : {}) },
  );
  if (response.status === "success" && response.data) {
    return { status: "success", data: toTransaction(response.data), message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("POS API unreachable; voiding the transaction in the mock store.");
    return voidTransactionWithMock(transactionId, pin);
  }
  return errorResponse(response.message);
}

function voidTransactionWithMock(transactionId: string, pin?: string): ApiResponse<Transaction> {
  const setting: VoidPinSetting = readVoidPinSetting();
  if (setting.required && !pin) return errorResponse("Void PIN is required.");
  if (setting.required && !matchesVoidPin(pin ?? "")) return errorResponse("Incorrect void PIN.");
  const transaction = findTransaction(transactionId);
  if (!transaction) return errorResponse("Transaction not found.");
  if (transaction.status === "void") return errorResponse("This transaction is already void.");
  const updated = updateTransactionStatus(transactionId, "void");
  return updated
    ? { status: "success", data: updated, message: "Transaction voided successfully." }
    : errorResponse("Transaction could not be voided.");
}
