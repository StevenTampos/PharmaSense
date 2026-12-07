import { useCallback, useEffect, useState } from "react";
import { changeVoidPin, getVoidPinSetting, setVoidPinRequired } from "@/services/settingsService";
import type { ApiResponse } from "@/types/api";
import type { VoidPinSetting } from "@/types/pos";

interface UseVoidPinSettingResult {
  setting: VoidPinSetting | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  successMessage: string | null;
  loadSetting: () => Promise<void>;
  updateRequirement: (required: boolean) => Promise<boolean>;
  updatePin: (currentPin: string, newPin: string) => Promise<ApiResponse<null>>;
  clearMessages: () => void;
}

/**
 * Loads and updates the administrator's void PIN settings.
 *
 * @returns Setting, request state, and setting actions.
 */
export function useVoidPinSetting(): UseVoidPinSettingResult {
  const [setting, setSetting] = useState<VoidPinSetting | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadSetting = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await getVoidPinSetting();
      if (response.status === "error" || !response.data) {
        setError(response.message);
      } else {
        setSetting(response.data);
      }
    } catch (caughtError: unknown) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load settings.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSetting();
  }, [loadSetting]);

  const updateRequirement = useCallback(async (required: boolean): Promise<boolean> => {
    setIsSaving(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const response = await setVoidPinRequired(required);
      if (response.status === "error" || !response.data) {
        setError(response.message);
        return false;
      }
      setSetting(response.data);
      setSuccessMessage(response.message);
      return true;
    } catch (caughtError: unknown) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to update settings.");
      return false;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const updatePin = useCallback(
    async (currentPin: string, newPin: string): Promise<ApiResponse<null>> => {
      setIsSaving(true);
      setError(null);
      setSuccessMessage(null);
      try {
        const response = await changeVoidPin(currentPin, newPin);
        if (response.status === "error") {
          setError(response.message);
          return response;
        }
        setSuccessMessage(response.message);
        return response;
      } catch (caughtError: unknown) {
        const message =
          caughtError instanceof Error ? caughtError.message : "Unable to change the void PIN.";
        setError(message);
        return { status: "error", data: null, message };
      } finally {
        setIsSaving(false);
      }
    },
    [],
  );

  const clearMessages = useCallback((): void => {
    setError(null);
    setSuccessMessage(null);
  }, []);

  return {
    setting,
    isLoading,
    isSaving,
    error,
    successMessage,
    loadSetting,
    updateRequirement,
    updatePin,
    clearMessages,
  };
}
