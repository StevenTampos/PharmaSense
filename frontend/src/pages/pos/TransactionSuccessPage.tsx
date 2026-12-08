import type { ReactElement } from "react";
import { Navigate, useNavigate } from "react-router";
import DashboardLayout from "@/components/layout/DashboardLayout";
import ReceiptView from "@/components/pos/ReceiptView";
import Button from "@/components/ui/Button";
import { usePosCart } from "@/context/PosCartContext";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";
import { ROUTES } from "@/lib/routes";

/**
 * Confirms a completed sale and offers printing or starting a new transaction.
 *
 * @returns The success page or a redirect if no transaction is available.
 */
function TransactionSuccessPage(): ReactElement {
  const navigate = useNavigate();
  const { completedTransaction } = usePosCart();

  if (!completedTransaction) {
    return <Navigate to={ROUTES.cashierHome} replace />;
  }

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 dark:border-emerald-900 dark:bg-emerald-950/30">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
            Transaction successful
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
            Thank you for your purchase
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Transaction {completedTransaction.transactionNumber}
          </p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Sale summary</h2>
          <ul className="mt-4 divide-y divide-slate-100 dark:divide-neutral-800">
            {completedTransaction.items.map((item, index) => (
              <li
                className="flex justify-between gap-4 py-3 text-sm"
                key={`${item.productId}-${index}`}
              >
                <span>
                  {item.name} × {item.quantity}
                </span>
                <span>{formatPosCurrency(item.subtotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-neutral-800">
            <div className="flex justify-between font-bold">
              <dt>Total</dt>
              <dd>{formatPosCurrency(completedTransaction.grandTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Amount received</dt>
              <dd>{formatPosCurrency(completedTransaction.receivedAmount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Change</dt>
              <dd>{formatPosCurrency(completedTransaction.changeAmount)}</dd>
            </div>
          </dl>
        </section>
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button
            className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 dark:border-neutral-700 dark:text-slate-200"
            onClick={() => {
              document.body.dataset.posPrinting = "true";
              window.print();
              delete document.body.dataset.posPrinting;
            }}
            type="button"
          >
            Print Receipt
          </button>
          <Button
            className="sm:w-auto"
            onClick={() => {
              navigate(ROUTES.newTransaction);
            }}
          >
            Start a new transaction
          </Button>
        </div>
        <ReceiptView transaction={completedTransaction} />
      </div>
    </DashboardLayout>
  );
}

export default TransactionSuccessPage;
