import type { ReactElement } from "react";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";
import type { PosTotals } from "@/lib/pos/computeTotals";

interface TotalsPanelProps {
  totals: PosTotals;
}

/**
 * Renders the item subtotal, VAT, discount, and payable total.
 *
 * @param props - Calculated totals.
 * @returns A sale totals panel.
 */
function TotalsPanel({ totals }: TotalsPanelProps): ReactElement {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Totals</h2>
      <dl className="mt-4 flex flex-col gap-3 text-sm">
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600 dark:text-slate-300">Subtotal</dt>
          <dd className="font-medium">{formatPosCurrency(totals.subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600 dark:text-slate-300">12% VAT</dt>
          <dd className="font-medium">{formatPosCurrency(totals.taxAmount)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-slate-600 dark:text-slate-300">Discount</dt>
          <dd className="font-medium">−{formatPosCurrency(totals.discountAmount)}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-base dark:border-neutral-800">
          <dt className="font-bold text-slate-900 dark:text-white">Total</dt>
          <dd className="font-bold text-teal-800 dark:text-teal-300">
            {formatPosCurrency(totals.total)}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        Estimate only. The backend is the source of truth for taxes and discounts.
      </p>
    </section>
  );
}

export default TotalsPanel;
