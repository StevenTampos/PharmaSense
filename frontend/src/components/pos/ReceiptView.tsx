import type { ReactElement } from "react";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";
import type { Transaction } from "@/types/pos";

interface ReceiptViewProps {
  transaction: Transaction;
}

/**
 * Renders the printable transaction receipt and marks it as unofficial.
 *
 * @param props - Completed transaction details.
 * @returns A print-only receipt.
 */
function ReceiptView({ transaction }: ReceiptViewProps): ReactElement {
  return (
    <article
      className="mx-auto hidden w-full max-w-sm border border-slate-300 bg-white p-6 text-black print:block"
      id="pos-receipt"
    >
      <div className="text-center">
        <h1 className="text-xl font-bold">Olympus Pharmacy</h1>
        <p className="mt-1 text-xs">Transaction receipt — not an official receipt</p>
      </div>
      <div className="mt-5 border-y border-dashed border-slate-500 py-3 text-xs">
        <p>Transaction: {transaction.transactionNumber}</p>
        <p>Date: {new Date(transaction.createdAt).toLocaleString()}</p>
        <p>Cashier: {transaction.cashierName}</p>
      </div>
      <ul className="my-4 space-y-2 text-xs">
        {transaction.items.map((item, index) => (
          <li className="flex justify-between gap-2" key={`${item.productId}-${index}`}>
            <span>
              {item.name} × {item.quantity}
            </span>
            <span>{formatPosCurrency(item.subtotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-1 border-t border-dashed border-slate-500 pt-3 text-xs">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatPosCurrency(transaction.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>VAT</dt>
          <dd>{formatPosCurrency(transaction.taxAmount)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Discount</dt>
          <dd>−{formatPosCurrency(transaction.discountAmount)}</dd>
        </div>
        <div className="flex justify-between font-bold">
          <dt>Total</dt>
          <dd>{formatPosCurrency(transaction.grandTotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Received</dt>
          <dd>{formatPosCurrency(transaction.receivedAmount)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Change</dt>
          <dd>{formatPosCurrency(transaction.changeAmount)}</dd>
        </div>
      </dl>
      <p className="mt-5 text-center text-xs">Thank you for your purchase.</p>
    </article>
  );
}

export default ReceiptView;
