import { useCallback, useEffect, useState } from "react";
import { searchProducts } from "@/services/posService";
import type { Product } from "@/types/pos";

interface UseProductSearchResult {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  search: (query: string) => Promise<void>;
}

/**
 * Loads product search results through the POS service.
 *
 * @returns Search results, loading/error state, and a search action.
 */
export function useProductSearch(): UseProductSearchResult {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(async (query: string): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await searchProducts(query);
      if (response.status === "error" || !response.data) {
        setError(response.message);
        setProducts([]);
      } else {
        setProducts(response.data);
      }
    } catch (caughtError: unknown) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to search products.");
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void search("");
  }, [search]);

  return { products, isLoading, error, search };
}
