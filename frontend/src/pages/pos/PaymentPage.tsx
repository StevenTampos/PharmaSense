import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { Navigate, useNavigate } from "react-router";
import Modal from "@/components/modal/Modal";
import ChangeDisplay from "@/components/pos/ChangeDisplay";
import PaymentSummary from "@/components/pos/PaymentSummary";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { usePosCart } from "@/context/PosCartContext";
import { useAuth } from "@/hooks/useAuth";
import { usePosCheckout } from "@/hooks/usePosCheckout";
import { computeTotals } from "@/lib/pos/computeTotals";
import { getPaymentBlockReason } from "@/lib/pos/paymentGuard";
import { validatePaymentAmount } from "@/lib/pos/validators";
import { ROUTES } from "@/lib/routes";
import type { TransactionPayload } from "@/types/pos";

/**
 * Collects customer payment, displays live change, and completes a transaction.
 *
 * @returns The payment page or a redirect when no cart exists.
 */
function PaymentPage(): ReactElement {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    items,
    discount,
    isPrescriptionVerified,
    receivedAmount,
    customerName,
    completedTransaction,
    previewTotals,
    setPaymentDetails,
    setCompletedTransaction,
  } = usePosCart();
  const checkout = usePosCheckout();
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [isInvalidAmountOpen, setIsInvalidAmountOpen] = useState(false);
  const effectivePrescriptionPresented = discount.prescriptionPresented || isPrescriptionVerified;
  const totals = previewTotals ?? computeTotals(items, discount, effectivePrescriptionPresented);

  if (items.length === 0 || completedTransaction) {
    return (
      <Navigate
        to={completedTransaction ? ROUTES.transactionSuccess : ROUTES.cashierHome}
        replace
      />
    );
  }

  if (getPaymentBlockReason(items, discount, isPrescriptionVerified) !== null) {
    return <Navigate to={ROUTES.newTransaction} replace />;
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setPaymentError(null);
    const validation = validatePaymentAmount(receivedAmount, totals.total);
    if (!validation.isValid) {
      if (validation.message === "Payment amount is below the total due.") {
        setIsInvalidAmountOpen(true);
      } else {
        setPaymentError(validation.message);
      }
      return;
    }
    if (!user) {
      setPaymentError("Your session has expired. Please sign in again.");
      return;
    }

    const payload: TransactionPayload = {
      items: items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      discountType: discount.type,
      discountIdNumber: discount.type === "none" ? null : discount.idNumber.trim(),
      bnpcWeeklyUsed: discount.bnpcWeeklyAmountUsed,
      receivedAmount: Number(receivedAmount),
      customerName: customerName.trim() || null,
      prescriptionPresented: discount.prescriptionPresented || isPrescriptionVerified,
      purchaseBookletNumber:
        discount.type === "pwd" && discount.purchaseBooklet.trim()
          ? discount.purchaseBooklet.trim()
          : null,
    };

    void finishTransaction(payload);
  }

  async function finishTransaction(payload: TransactionPayload): Promise<void> {
    if (!user) return;
    const response = await checkout.complete(payload, user);
    if (response.status === "success" && response.data) {
      setCompletedTransaction(response.data);
      navigate(ROUTES.transactionSuccess);
    }
  }

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-300">
            Point of Sale
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Payment
          </h1>
        </div>
        <PaymentSummary items={items} totals={totals} />
        <form className="grid gap-5 md:grid-cols-2" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4">
            <label
              className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
              htmlFor="amount-received"
            >
              Amount received
              <input
                autoComplete="off"
                className="rounded-lg border border-slate-300 bg-white px-3 py-3 text-slate-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                id="amount-received"
                min="0"
                onChange={(event) => {
                  setPaymentDetails(event.target.value, customerName);
                  setPaymentError(null);
                }}
                step="0.01"
                type="number"
                value={receivedAmount}
              />
            </label>
            <label
              className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
              htmlFor="customer-name"
            >
              Customer name (optional)
              <input
                className="rounded-lg border border-slate-300 bg-white px-3 py-3 text-slate-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                id="customer-name"
                onChange={(event) => setPaymentDetails(receivedAmount, event.target.value)}
                value={customerName}
              />
            </label>
            <ChangeDisplay receivedAmount={receivedAmount} total={totals.total} />
            {(paymentError || checkout.error) && <Alert>{paymentError || checkout.error}</Alert>}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 dark:border-neutral-700 dark:text-slate-200"
                onClick={() => navigate(ROUTES.newTransaction)}
                type="button"
              >
                Back
              </button>
              <Button disabled={checkout.isLoading} type="submit">
                {checkout.isLoading ? "Completing..." : "Complete Transaction"}
              </Button>
            </div>
          </div>
        </form>
      </div>
      {isInvalidAmountOpen && (
        <Modal onClose={() => setIsInvalidAmountOpen(false)} title="Invalid Payment Amount">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            The amount received cannot be less than the transaction total of ₱
            {totals.total.toFixed(2)}.
          </p>
          <Button className="mt-6 sm:w-auto" onClick={() => setIsInvalidAmountOpen(false)}>
            Edit amount
          </Button>
        </Modal>
      )}
    </DashboardLayout>
  );
}

export default PaymentPage;
