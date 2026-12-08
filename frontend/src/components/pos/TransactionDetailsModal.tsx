import type { ReactElement } from "react";
import Modal from "@/components/modal/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";
import type { Transaction } from "@/types/pos";

interface TransactionDetailsModalProps {
  transaction: Transaction;
  onClose: () => void;
}

/**
 * Presents item, tax, discount, payment, and status details for a sale.
 *
 * @param props - Transaction details and close action.
 * @returns The transaction details modal.
 */
function TransactionDetailsModal({
  transaction,
  onClose,
}: TransactionDetailsModalProps): ReactElement {
  return (
    <Modal onClose={onClose} title={`Transaction ${transaction.transactionNumber}`}>
      <div className="flex items-center justify-between gap-4 text-sm">
        <span className="text-slate-600 dark:text-slate-300">
          {new Date(transaction.createdAt).toLocaleString()}
        </span>
        <StatusBadge status={transaction.status} />
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2" scope="col">
                Item
              </th>
              <th className="px-2 py-2" scope="col">
                Qty
              </th>
              <th className="px-2 py-2" scope="col">
                Price
              </th>
              <th className="py-2 text-right" scope="col">
                Subtotal
              </th>
            </tr>
          </thead>
          <tbody>
            {transaction.items.map((item, index) => (
              <tr
                className="border-t border-slate-100 dark:border-neutral-800"
                key={`${item.productId}-${index}`}
              >
                <td className="py-3">{item.name}</td>
                <td className="px-2 py-3">{item.quantity}</td>
                <td className="px-2 py-3">{formatPosCurrency(item.unitPrice)}</td>
                <td className="py-3 text-right">{formatPosCurrency(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-neutral-800">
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
          <dt>Payment</dt>
          <dd>{formatPosCurrency(transaction.receivedAmount)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Change</dt>
          <dd>{formatPosCurrency(transaction.changeAmount)}</dd>
        </div>
      </dl>
    </Modal>
  );
}

export default TransactionDetailsModal;
