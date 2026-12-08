import { createContext, useContext, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import type {
  CartItem,
  DiscountInput,
  Product,
  Transaction,
  TransactionPreview,
} from "@/types/pos";

interface PosCartContextValue {
  items: CartItem[];
  discount: DiscountInput;
  isPrescriptionVerified: boolean;
  receivedAmount: string;
  customerName: string;
  completedTransaction: Transaction | null;
  previewTotals: TransactionPreview | null;
  addItem: (product: Product, quantity: number) => string | null;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  setDiscount: (discount: Partial<DiscountInput>) => void;
  setPrescriptionVerified: (verified: boolean) => void;
  setPaymentDetails: (receivedAmount: string, customerName: string) => void;
  setCompletedTransaction: (transaction: Transaction) => void;
  setPreviewTotals: (totals: TransactionPreview) => void;
  resetForNewSale: () => void;
}

const INITIAL_DISCOUNT: DiscountInput = {
  type: "none",
  idNumber: "",
  purchaseBooklet: "",
  prescriptionPresented: false,
  bnpcWeeklyAmountUsed: 0,
};

const PosCartContext = createContext<PosCartContextValue | null>(null);

interface PosCartProviderProps {
  children: ReactNode;
}

/**
 * Keeps cart, discount, prescription, and payment state alive across POS route navigation.
 *
 * @param props - POS route subtree.
 * @returns The cart context provider.
 */
export function PosCartProvider({ children }: PosCartProviderProps): ReactElement {
  const [items, setItems] = useState<CartItem[]>([]);
  const [discount, setDiscountState] = useState<DiscountInput>(INITIAL_DISCOUNT);
  const [isPrescriptionVerified, setPrescriptionVerified] = useState(false);
  const [receivedAmount, setReceivedAmount] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [completedTransaction, setCompletedTransactionState] = useState<Transaction | null>(null);
  const [previewTotals, setPreviewTotalsState] = useState<TransactionPreview | null>(null);

  function addItem(product: Product, quantity: number): string | null {
    const existing = items.find((item) => item.product.id === product.id);
    const nextQuantity = quantity + (existing?.quantity ?? 0);
    if (nextQuantity > product.availableStock) {
      return "Quantity cannot exceed available stock.";
    }
    setCompletedTransactionState(null);
    setPreviewTotalsState(null);
    if (product.requiresPrescription) {
      setPrescriptionVerified(false);
    }
    setItems((currentItems) =>
      existing
        ? currentItems.map((item) =>
            item.product.id === product.id ? { ...item, quantity: nextQuantity } : item,
          )
        : [...currentItems, { product, quantity }],
    );
    return null;
  }

  function removeItem(productId: string): void {
    setItems((currentItems) => currentItems.filter((item) => item.product.id !== productId));
    setPreviewTotalsState(null);
  }

  function clearCart(): void {
    setItems([]);
    setDiscountState(INITIAL_DISCOUNT);
    setPrescriptionVerified(false);
    setReceivedAmount("");
    setCustomerName("");
    setCompletedTransactionState(null);
    setPreviewTotalsState(null);
  }

  function setDiscount(nextDiscount: Partial<DiscountInput>): void {
    setDiscountState((currentDiscount) => ({ ...currentDiscount, ...nextDiscount }));
    setPreviewTotalsState(null);
  }

  function setPaymentDetails(nextReceivedAmount: string, nextCustomerName: string): void {
    setReceivedAmount(nextReceivedAmount);
    setCustomerName(nextCustomerName);
  }

  function setCompletedTransaction(transaction: Transaction): void {
    clearCart();
    setCompletedTransactionState(transaction);
  }

  function setPreviewTotals(totals: TransactionPreview): void {
    setPreviewTotalsState(totals);
  }

  function resetForNewSale(): void {
    clearCart();
  }

  return (
    <PosCartContext.Provider
      value={{
        items,
        discount,
        isPrescriptionVerified,
        receivedAmount,
        customerName,
        completedTransaction,
        previewTotals,
        addItem,
        removeItem,
        clearCart,
        setDiscount,
        setPrescriptionVerified,
        setPaymentDetails,
        setCompletedTransaction,
        setPreviewTotals,
        resetForNewSale,
      }}
    >
      {children}
    </PosCartContext.Provider>
  );
}

/**
 * Reads the current POS cart state and actions.
 *
 * @returns The POS cart context value.
 * @throws An error when called outside PosCartProvider.
 */
export function usePosCart(): PosCartContextValue {
  const context = useContext(PosCartContext);
  if (!context) {
    throw new Error("usePosCart must be used within PosCartProvider.");
  }
  return context;
}
