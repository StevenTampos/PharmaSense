import type { ReactElement } from "react";
import type { Product } from "@/types/pos";

interface ProductSearchProps {
  products: Product[];
  query: string;
  isLoading: boolean;
  error: string | null;
  onSearch: (query: string) => void;
  onSelect: (product: Product) => void;
}

/**
 * Renders product search and matching selectable catalog entries.
 *
 * @param props - Search state, results, and selection handlers.
 * @returns The product search panel.
 */
function ProductSearch({
  products,
  query,
  isLoading,
  error,
  onSearch,
  onSelect,
}: ProductSearchProps): ReactElement {
  const matchingProducts = products.filter((product) => product.status === "active");

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
      <label
        className="mb-2 block text-sm font-semibold text-slate-800 dark:text-white"
        htmlFor="pos-product-search"
      >
        Search products
      </label>
      <input
        autoComplete="off"
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
        id="pos-product-search"
        onChange={(event) => onSearch(event.target.value)}
        placeholder="Search by name, brand, or barcode"
        type="search"
        value={query}
      />
      {error && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-sm text-red-700 dark:text-red-300" role="alert">
            {error}
          </p>
          <button
            className="text-sm font-semibold text-teal-800 underline dark:text-teal-300"
            disabled={isLoading}
            onClick={() => onSearch(query)}
            type="button"
          >
            Try again
          </button>
        </div>
      )}
      {isLoading ? (
        <p aria-live="polite" className="py-5 text-sm text-slate-500" role="status">
          Searching products...
        </p>
      ) : matchingProducts.length === 0 ? (
        <p className="py-5 text-sm text-slate-500 dark:text-slate-400">No products found</p>
      ) : (
        <ul className="mt-3 max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-neutral-800">
          {matchingProducts.map((product) => (
            <li key={product.id}>
              <button
                className="flex w-full items-center justify-between gap-4 py-3 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-neutral-900"
                disabled={product.availableStock < 1}
                onClick={() => onSelect(product)}
                type="button"
              >
                <span>
                  <span className="block font-medium text-slate-900 dark:text-white">
                    {product.name}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
                    {product.category} · Stock: {product.availableStock}
                    {product.availableStock < 1 ? " · Out of stock" : ""}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-semibold text-teal-800 dark:text-teal-300">
                  ₱{product.sellingPrice.toFixed(2)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default ProductSearch;
