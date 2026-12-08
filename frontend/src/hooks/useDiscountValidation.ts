import { useState } from "react";
import { validateDiscountId } from "@/services/posService";

interface UseDiscountValidationResult {
  isValidating: boolean;
  error: string | null;
  message: string | null;
  validateId: (idNumber: string, type: "senior" | "pwd") => Promise<boolean>;
  clear: () => void;
}

/**
 * Validates senior citizen and PWD identifiers through the POS service.
 *
 * @returns Validation state and actions.
 */
export function useDiscountValidation(): UseDiscountValidationResult {
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function validateId(idNumber: string, type: "senior" | "pwd"): Promise<boolean> {
    setIsValidating(true);
    setError(null);
    setMessage(null);
    try {
      const response = await validateDiscountId({ idNumber, type });
      if (response.status === "error" || !response.data?.valid) {
        setError(
          response.data?.message || response.message || "Discount ID could not be verified.",
        );
        return false;
      }
      setMessage(response.data.message);
      return true;
    } catch (caughtError: unknown) {
      setError(
        caughtError instanceof Error ? caughtError.message : "Unable to validate the discount ID.",
      );
      return false;
    } finally {
      setIsValidating(false);
    }
  }

  function clear(): void {
    setError(null);
    setMessage(null);
  }

  return { isValidating, error, message, validateId, clear };
}
