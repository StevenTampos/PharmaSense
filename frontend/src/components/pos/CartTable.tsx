import type { ReactElement } from "react";
import EmptyState from "@/components/ui/EmptyState";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";
import type { CartItem } from "@/types/pos";

interface CartTableProps {
  items: CartItem[];
  onRemove: (productId: string) => void;
}

/**
 * Displays cart items, prescription/controlled-drug indicators, and remove actions.
 *
 * @param props - Cart rows and remove handler.
 * @returns The item table or its empty state.
 */
function CartTable({ items, onRemove }: CartTableProps): ReactElement {
  if (items.length === 0) {
    return (
      <EmptyState title="Your item list is empty" description="Search for a product to begin." />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-neutral-900 dark:text-slate-400">
          <tr>
            <th className="px-4 py-3" scope="col">
              Item
            </th>
            <th className="px-4 py-3" scope="col">
              Quantity
            </th>
            <th className="px-4 py-3" scope="col">
              Unit price
            </th>
            <th className="px-4 py-3" scope="col">
              Subtotal
            </th>
            <th className="relative px-4 py-3" scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map(({ product, quantity }) => (
            <tr className="border-t border-slate-200 dark:border-neutral-800" key={product.id}>
              <td className="px-4 py-4 font-medium text-slate-900 dark:text-white">
                {product.name}
                <span className="ml-2 inline-flex flex-wrap gap-1">
                  {product.requiresPrescription && (
                    <span
                      aria-label="Prescription item"
                      className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                    >
                      Rx
                    </span>
                  )}
                  {product.isControlled && (
                    <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-950 dark:text-red-200">
                      Controlled Drug
                    </span>
                  )}
                </span>
              </td>
              <td className="px-4 py-4">{quantity}</td>
              <td className="px-4 py-4">{formatPosCurrency(product.sellingPrice)}</td>
              <td className="px-4 py-4">{formatPosCurrency(product.sellingPrice * quantity)}</td>
              <td className="px-4 py-4">
                <button
                  className="font-semibold text-red-700 underline underline-offset-2 dark:text-red-300"
                  onClick={() => onRemove(product.id)}
                  type="button"
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default CartTable;
