import type { FormEvent, ReactElement } from "react";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";
import type { Product } from "@/types/pos";

interface ProductDetailsProps {
  product: Product;
  quantity: string;
  error: string | null;
  onQuantityChange: (quantity: string) => void;
  onAdd: () => void;
}

/**
 * Displays selected product details and validates quantity before adding to the cart.
 *
 * @param props - Product, quantity state, and add handlers.
 * @returns Product details and quantity form.
 */
function ProductDetails({
  product,
  quantity,
  error,
  onQuantityChange,
  onAdd,
}: ProductDetailsProps): ReactElement {
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onAdd();
  }

  return (
    <section className="rounded-2xl border border-teal-200 bg-teal-50 p-5 dark:border-teal-900 dark:bg-teal-950/30">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">{product.name}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Available stock: {product.availableStock} {product.unit}
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Unit price: {formatPosCurrency(product.sellingPrice)}
          </p>
          {product.requiresPrescription && (
            <span className="mt-3 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              Prescription required
            </span>
          )}
        </div>
        <form className="flex items-end gap-2" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-2 text-sm font-medium" htmlFor="pos-quantity">
            Quantity
            <input
              className="w-24 rounded-lg border border-slate-300 bg-white px-3 py-3 text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
              id="pos-quantity"
              inputMode="numeric"
              onChange={(event) => onQuantityChange(event.target.value)}
              type="text"
              value={quantity}
            />
          </label>
          <button
            className="rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800"
            type="submit"
          >
            Add item
          </button>
        </form>
      </div>
      {error && (
        <p className="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

export default ProductDetails;
