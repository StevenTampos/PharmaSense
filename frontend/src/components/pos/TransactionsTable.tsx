import type { ReactElement } from "react";
import EmptyState from "@/components/ui/EmptyState";
import StatusBadge from "@/components/ui/StatusBadge";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";
import type { Transaction } from "@/types/pos";

interface TransactionsTableProps {
  transactions: Transaction[];
  isAdministrator: boolean;
  onView: (transaction: Transaction) => void;
  onVoid: (transaction: Transaction) => void;
}

/**
 * Lists transaction history with role-aware cashier detail and void actions.
 *
 * @param props - Transactions, role display, and row actions.
 * @returns The transaction table or empty state.
 */
function TransactionsTable({
  transactions,
  isAdministrator,
  onView,
  onVoid,
}: TransactionsTableProps): ReactElement {
  if (transactions.length === 0) {
    return (
      <EmptyState title="No transactions found" description="Try changing the search or filters." />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-neutral-900 dark:text-slate-400">
          <tr>
            <th className="px-4 py-3" scope="col">
              Transaction number
            </th>
            <th className="px-4 py-3" scope="col">
              Date / time
            </th>
            {isAdministrator && (
              <th className="px-4 py-3" scope="col">
                Cashier
              </th>
            )}
            <th className="px-4 py-3" scope="col">
              Total
            </th>
            <th className="px-4 py-3" scope="col">
              Status
            </th>
            <th className="px-4 py-3" scope="col">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {transactions.map((transaction) => (
            <tr className="border-t border-slate-200 dark:border-neutral-800" key={transaction.id}>
              <td className="px-4 py-4 font-semibold text-slate-900 dark:text-white">
                {transaction.transactionNumber}
              </td>
              <td className="px-4 py-4">{new Date(transaction.createdAt).toLocaleString()}</td>
              {isAdministrator && <td className="px-4 py-4">{transaction.cashierName}</td>}
              <td className="px-4 py-4">{formatPosCurrency(transaction.grandTotal)}</td>
              <td className="px-4 py-4">
                <StatusBadge status={transaction.status} />
              </td>
              <td className="px-4 py-4">
                <div className="flex gap-3">
                  <button
                    className="font-semibold text-teal-800 underline dark:text-teal-300"
                    onClick={() => onView(transaction)}
                    type="button"
                  >
                    View
                  </button>
                  {transaction.status === "completed" && (
                    <button
                      className="font-semibold text-red-700 underline dark:text-red-300"
                      onClick={() => onVoid(transaction)}
                      type="button"
                    >
                      Void
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default TransactionsTable;
