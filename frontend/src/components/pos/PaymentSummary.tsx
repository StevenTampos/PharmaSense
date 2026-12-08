import type { ReactElement } from "react";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";
import type { CartItem } from "@/types/pos";
import type { PosTotals } from "@/lib/pos/computeTotals";

interface PaymentSummaryProps {
  items: CartItem[];
  totals: PosTotals;
}

/**
 * Shows the receipt itemization and totals before accepting payment.
 *
 * @param props - Cart items and calculated totals.
 * @returns A payment summary.
 */
function PaymentSummary({ items, totals }: PaymentSummaryProps): ReactElement {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
      <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Receipt information</h2>
      <ul className="mt-4 divide-y divide-slate-100 dark:divide-neutral-800">
        {items.map(({ product, quantity }) => (
          <li className="flex justify-between gap-4 py-3 text-sm" key={product.id}>
            <span className="text-slate-700 dark:text-slate-200">
              {product.name} × {quantity}
            </span>
            <span className="font-medium">
              {formatPosCurrency(product.sellingPrice * quantity)}
            </span>
          </li>
        ))}
      </ul>
      <dl className="mt-2 flex flex-col gap-3 border-t border-slate-200 pt-4 text-sm dark:border-neutral-800">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatPosCurrency(totals.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>VAT</dt>
          <dd>{formatPosCurrency(totals.taxAmount)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Discount</dt>
          <dd>−{formatPosCurrency(totals.discountAmount)}</dd>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold dark:border-neutral-800">
          <dt>Total</dt>
          <dd>{formatPosCurrency(totals.total)}</dd>
        </div>
      </dl>
    </section>
  );
}

export default PaymentSummary;
