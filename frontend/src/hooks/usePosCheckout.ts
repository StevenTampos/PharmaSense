import { useState } from "react";
import {
  createTransaction as createTransactionRequest,
  previewTransaction as previewTransactionRequest,
} from "@/services/posService";
import type { AuthUser } from "@/types/auth";
import type { ApiResponse } from "@/types/api";
import type { Transaction, TransactionPayload, TransactionPreview } from "@/types/pos";

interface UsePosCheckoutResult {
  isLoading: boolean;
  error: string | null;
  preview: TransactionPreview | null;
  loadPreview: (payload: TransactionPayload) => Promise<TransactionPreview | null>;
  complete: (payload: TransactionPayload, cashier: AuthUser) => Promise<ApiResponse<Transaction>>;
}

/**
 * Coordinates transaction preview and completion through the POS service.
 *
 * @returns Checkout loading/error state and service actions.
 */
export function usePosCheckout(): UsePosCheckoutResult {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<TransactionPreview | null>(null);

  async function loadPreview(payload: TransactionPayload): Promise<TransactionPreview | null> {
    setIsLoading(true);
    setError(null);
    try {
      const response = await previewTransactionRequest(payload);
      if (response.status === "error" || !response.data) {
        setError(response.message);
        setPreview(null);
        return null;
      }
      setPreview(response.data);
      return response.data;
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to preview this transaction.",
      );
      setPreview(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  async function complete(
    payload: TransactionPayload,
    cashier: AuthUser,
  ): Promise<ApiResponse<Transaction>> {
    setIsLoading(true);
    setError(null);
    try {
      const response = await createTransactionRequest(payload, cashier);
      if (response.status === "error" || !response.data) {
        setError(response.message);
      }
      return response;
    } catch (caughtError: unknown) {
      const message =
        caughtError instanceof Error ? caughtError.message : "Unable to complete this transaction.";
      setError(message);
      return { status: "error", data: null, message };
    } finally {
      setIsLoading(false);
    }
  }

  return { isLoading, error, preview, loadPreview, complete };
}
