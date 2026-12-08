import { useCallback, useEffect, useState } from "react";
import { getTransaction, listTransactions, voidTransaction } from "@/services/posService";
import type { AuthUser } from "@/types/auth";
import type { Transaction, TransactionFilters } from "@/types/pos";

const EMPTY_FILTERS: TransactionFilters = {
  search: "",
  status: "",
  dateFrom: "",
  dateTo: "",
  cashierId: "",
};

interface UseTransactionsResult {
  transactions: Transaction[];
  filters: TransactionFilters;
  isLoading: boolean;
  isActionLoading: boolean;
  error: string | null;
  actionError: string | null;
  selectedTransaction: Transaction | null;
  isDetailsLoading: boolean;
  detailsError: string | null;
  setFilters: (filters: TransactionFilters) => void;
  loadTransactions: () => Promise<void>;
  loadTransaction: (transactionId: string) => Promise<void>;
  clearSelectedTransaction: () => void;
  clearActionError: () => void;
  voidSale: (transactionId: string, pin?: string) => Promise<boolean>;
}

/**
 * Loads, filters, and voids transaction history through the POS service.
 *
 * @param user - Signed-in identity used by the mock service to scope cashier results.
 * @returns History data, state, filters, and transaction actions.
 */
export function useTransactions(user: AuthUser): UseTransactionsResult {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filters, setFilters] = useState<TransactionFilters>(EMPTY_FILTERS);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [isDetailsLoading, setIsDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const loadTransactions = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await listTransactions(filters, user);
      if (response.status === "error" || !response.data) {
        setError(response.message);
      } else {
        setTransactions(response.data);
      }
    } catch (caughtError: unknown) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load transactions.");
    } finally {
      setIsLoading(false);
    }
  }, [filters, user]);

  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const loadTransaction = useCallback(async (transactionId: string): Promise<void> => {
    setIsDetailsLoading(true);
    setDetailsError(null);
    try {
      const response = await getTransaction(transactionId);
      if (response.status === "error" || !response.data) {
        setDetailsError(response.message);
      } else {
        setSelectedTransaction(response.data);
      }
    } catch (caughtError: unknown) {
      setDetailsError(
        caughtError instanceof Error ? caughtError.message : "Unable to load transaction details.",
      );
    } finally {
      setIsDetailsLoading(false);
    }
  }, []);

  const clearSelectedTransaction = useCallback((): void => {
    setSelectedTransaction(null);
    setDetailsError(null);
  }, []);

  const clearActionError = useCallback((): void => {
    setActionError(null);
  }, []);

  const voidSale = useCallback(async (transactionId: string, pin?: string): Promise<boolean> => {
    setIsActionLoading(true);
    setActionError(null);
    try {
      const response = await voidTransaction(transactionId, pin);
      if (response.status === "error" || !response.data) {
        setActionError(response.message);
        return false;
      }
      setTransactions((currentTransactions) =>
        currentTransactions.map((transaction) =>
          transaction.id === response.data?.id ? response.data : transaction,
        ),
      );
      return true;
    } catch (caughtError: unknown) {
      setActionError(
        caughtError instanceof Error ? caughtError.message : "Unable to void transaction.",
      );
      return false;
    } finally {
      setIsActionLoading(false);
    }
  }, []);

  return {
    transactions,
    filters,
    isLoading,
    isActionLoading,
    error,
    actionError,
    selectedTransaction,
    isDetailsLoading,
    detailsError,
    setFilters,
    loadTransactions,
    loadTransaction,
    clearSelectedTransaction,
    clearActionError,
    voidSale,
  };
}
