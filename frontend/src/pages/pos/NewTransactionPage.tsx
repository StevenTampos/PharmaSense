import { useState } from "react";
import type { ReactElement } from "react";
import { useNavigate } from "react-router";
import CartTable from "@/components/pos/CartTable";
import DiscountPanel from "@/components/pos/DiscountPanel";
import ProductDetails from "@/components/pos/ProductDetails";
import ProductSearch from "@/components/pos/ProductSearch";
import TotalsPanel from "@/components/pos/TotalsPanel";
import VerifyPrescriptionModal from "@/components/pos/VerifyPrescriptionModal";
import ConfirmDialog from "@/components/modal/ConfirmDialog";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { useAuth } from "@/hooks/useAuth";
import { useDiscountValidation } from "@/hooks/useDiscountValidation";
import { usePosCart } from "@/context/PosCartContext";
import { usePosCheckout } from "@/hooks/usePosCheckout";
import { useProductSearch } from "@/hooks/useProductSearch";
import { computeTotals } from "@/lib/pos/computeTotals";
import { getPaymentBlockReason } from "@/lib/pos/paymentGuard";
import { validateDiscount, validateQuantity } from "@/lib/pos/validators";
import { getHomePathForRole } from "@/lib/roles";
import { ROUTES } from "@/lib/routes";
import type { Product, TransactionPayload } from "@/types/pos";

/**
 * Composes product search, discount entry, cart review, and payment navigation.
 *
 * @returns The new transaction page.
 */
function NewTransactionPage(): ReactElement {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { products, isLoading, error, search } = useProductSearch();
  const {
    items,
    discount,
    isPrescriptionVerified,
    setPreviewTotals,
    addItem,
    removeItem,
    clearCart,
    setDiscount,
    setPrescriptionVerified,
  } = usePosCart();
  const {
    isValidating,
    error: validationError,
    message,
    validateId,
    clear,
  } = useDiscountValidation();
  const checkout = usePosCheckout();
  const [query, setQuery] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [quantityError, setQuantityError] = useState<string | null>(null);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [isPrescriptionModalOpen, setIsPrescriptionModalOpen] = useState(false);
  const effectivePrescriptionPresented = discount.prescriptionPresented || isPrescriptionVerified;
  const totals = computeTotals(items, discount, effectivePrescriptionPresented);
  const discountValidation = validateDiscount(discount);
  const paymentBlockReason = getPaymentBlockReason(items, discount, isPrescriptionVerified);

  function createPayload(prescriptionVerified = isPrescriptionVerified): TransactionPayload {
    return {
      items: items.map(({ product, quantity: itemQuantity }) => ({
        productId: product.id,
        quantity: itemQuantity,
      })),
      discountType: discount.type,
      discountIdNumber: discount.type === "none" ? null : discount.idNumber.trim(),
      bnpcWeeklyUsed: discount.bnpcWeeklyAmountUsed,
      receivedAmount: totals.total,
      customerName: null,
      prescriptionPresented: effectivePrescriptionPresented || prescriptionVerified,
      purchaseBookletNumber:
        discount.type === "pwd" && discount.purchaseBooklet.trim()
          ? discount.purchaseBooklet.trim()
          : null,
    };
  }

  async function handlePreviewAndContinue(
    prescriptionVerified = isPrescriptionVerified,
  ): Promise<void> {
    if (validationError) {
      setQuantityError(validationError);
      return;
    }
    if (!discountValidation.isValid) {
      setQuantityError(discountValidation.message);
      return;
    }

    const preview = await checkout.loadPreview(createPayload(prescriptionVerified));
    if (preview) {
      setPreviewTotals(preview);
      navigate(ROUTES.payment);
    }
  }

  function handleSelectProduct(product: Product): void {
    setSelectedProduct(product);
    setQuantity("1");
    setQuantityError(null);
  }

  function handleAddItem(): void {
    if (!selectedProduct) return;
    const existingQuantity =
      items.find((item) => item.product.id === selectedProduct.id)?.quantity ?? 0;
    const quantityValidation = validateQuantity(
      quantity,
      selectedProduct.availableStock - existingQuantity,
    );
    if (!quantityValidation.isValid) {
      setQuantityError(quantityValidation.message);
      return;
    }

    const addError = addItem(selectedProduct, Number(quantity));
    if (addError) {
      setQuantityError(addError);
      return;
    }
    setSelectedProduct(null);
    setQuantity("1");
    setQuantityError(null);
  }

  async function handleValidateDiscountId(): Promise<void> {
    if (discount.type === "none") return;
    await validateId(discount.idNumber, discount.type);
  }

  function handleDiscountChange(nextDiscount: Partial<typeof discount>): void {
    setDiscount(nextDiscount);
    clear();
    setQuantityError(null);
  }

  function handleProceed(): void {
    if (paymentBlockReason === "prescription-unverified") {
      setIsPrescriptionModalOpen(true);
      return;
    }
    if (paymentBlockReason === "invalid-discount") {
      setQuantityError(discountValidation.message);
      return;
    }
    if (paymentBlockReason === "empty-cart") return;
    void handlePreviewAndContinue();
  }

  function handlePrescriptionProceed(): void {
    setPrescriptionVerified(true);
    setIsPrescriptionModalOpen(false);
    void handlePreviewAndContinue(true);
  }

  function handleConfirmCancel(): void {
    clearCart();
    setIsCancelDialogOpen(false);
    navigate(getHomePathForRole(user?.role ?? "cashier_pharmacist"));
  }

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-300">
              Point of Sale
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              New Transaction
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Cashier: {user?.fullName ?? "Current user"}
          </p>
        </div>

        <DiscountPanel
          discount={discount}
          isValidating={isValidating}
          onChange={handleDiscountChange}
          onValidateId={() => void handleValidateDiscountId()}
          validationError={validationError}
          validationMessage={message}
        />

        <ProductSearch
          error={error}
          isLoading={isLoading}
          onSearch={(nextQuery) => {
            setQuery(nextQuery);
            void search(nextQuery);
          }}
          onSelect={handleSelectProduct}
          products={products}
          query={query}
        />

        {selectedProduct && (
          <ProductDetails
            error={quantityError}
            onAdd={handleAddItem}
            onQuantityChange={(nextQuantity) => {
              setQuantity(nextQuantity);
              setQuantityError(null);
            }}
            product={selectedProduct}
            quantity={quantity}
          />
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-neutral-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Item List</h2>
          </div>
          <CartTable items={items} onRemove={removeItem} />
        </section>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex flex-col gap-3">
            {quantityError && !selectedProduct && <Alert>{quantityError}</Alert>}
            {checkout.error && <Alert>{checkout.error}</Alert>}
            {!discountValidation.isValid && discount.type !== "none" && (
              <Alert>{discountValidation.message ?? "Discount details are incomplete."}</Alert>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 dark:border-neutral-700 dark:text-slate-200"
                onClick={() => setIsCancelDialogOpen(true)}
                type="button"
              >
                Cancel Transaction
              </button>
              {paymentBlockReason === "prescription-unverified" ? (
                <Button
                  className="bg-amber-500 hover:bg-amber-600 focus-visible:outline-amber-700"
                  disabled={items.length === 0 || checkout.isLoading}
                  onClick={handleProceed}
                >
                  Verify Prescription
                </Button>
              ) : (
                <Button
                  disabled={items.length === 0 || checkout.isLoading || !discountValidation.isValid}
                  onClick={handleProceed}
                >
                  {checkout.isLoading ? "Checking..." : "Proceed to Payment"}
                </Button>
              )}
            </div>
          </div>
          <TotalsPanel totals={totals} />
        </div>
      </div>

      {isCancelDialogOpen && (
        <ConfirmDialog
          message="Cancel this transaction and clear all items and discount details?"
          onCancel={() => setIsCancelDialogOpen(false)}
          onConfirm={handleConfirmCancel}
          title="Cancel Transaction"
        />
      )}
      {isPrescriptionModalOpen && (
        <VerifyPrescriptionModal
          onClose={() => setIsPrescriptionModalOpen(false)}
          onProceed={handlePrescriptionProceed}
        />
      )}
    </DashboardLayout>
  );
}

export default NewTransactionPage;
