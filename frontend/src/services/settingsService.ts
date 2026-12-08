import {
  matchesVoidPin,
  readVoidPinSetting,
  updateVoidPin,
  updateVoidPinRequirement,
} from "@/mocks/mockSettingsStore";
import { apiRequest } from "@/services/apiClient";
import type { ApiResponse } from "@/types/api";
import type { VoidPinSetting } from "@/types/pos";

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

function errorResponse<T>(message: string): ApiResponse<T> {
  return { status: "error", data: null, message };
}

/**
 * Loads the void PIN requirement from the backend or mock settings.
 *
 * @returns The current setting.
 */
export async function getVoidPinSetting(): Promise<ApiResponse<VoidPinSetting>> {
  if (USE_MOCK) {
    return {
      status: "success",
      data: readVoidPinSetting(),
      message: "Void PIN setting loaded.",
    };
  }

  // TODO(backend): GET /api/settings/void-pin; no request body; returns ApiResponse<{ required: boolean }>.
  const response = await apiRequest<VoidPinSetting>("/api/settings/void-pin");
  if (response.status === "success" && response.data) {
    return { status: "success", data: response.data, message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("Settings API unreachable; falling back to mock void PIN settings.");
    return {
      status: "success",
      data: readVoidPinSetting(),
      message: "Void PIN setting loaded (mock).",
    };
  }
  return errorResponse(response.message);
}

/**
 * Updates whether void transactions require a PIN.
 *
 * @param required - Whether a PIN is required.
 * @returns The updated setting.
 */
export async function setVoidPinRequired(required: boolean): Promise<ApiResponse<VoidPinSetting>> {
  if (USE_MOCK) {
    return {
      status: "success",
      data: updateVoidPinRequirement(required),
      message: "Void PIN requirement updated.",
    };
  }

  // TODO(backend): PUT /api/settings/void-pin; body { required }; returns ApiResponse<{ required: boolean }>.
  const response = await apiRequest<VoidPinSetting>("/api/settings/void-pin", {
    method: "PUT",
    body: JSON.stringify({ required }),
  });
  if (response.status === "success" && response.data) {
    return { status: "success", data: response.data, message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("Settings API unreachable; updating the mock void PIN setting.");
    return {
      status: "success",
      data: updateVoidPinRequirement(required),
      message: "Void PIN requirement updated (mock).",
    };
  }
  return errorResponse(response.message);
}

/**
 * Changes the void PIN through the backend or mock settings store.
 *
 * @param currentPin - Current PIN value.
 * @param newPin - New PIN value.
 * @returns Success status or a service error.
 */
export async function changeVoidPin(
  currentPin: string,
  newPin: string,
): Promise<ApiResponse<null>> {
  if (USE_MOCK) {
    return updateMockVoidPin(currentPin, newPin);
  }

  // TODO(backend): PUT /api/settings/void-pin/pin; body { current_pin, new_pin }; returns ApiResponse<null>.
  const response = await apiRequest<null>("/api/settings/void-pin/pin", {
    method: "PUT",
    body: JSON.stringify({ current_pin: currentPin, new_pin: newPin }),
  });
  if (response.status === "success") {
    return { status: "success", data: null, message: response.message };
  }
  if (response.isNetworkError) {
    console.warn("Settings API unreachable; changing the PIN in mock settings.");
    return updateMockVoidPin(currentPin, newPin);
  }
  return errorResponse(response.message);
}

function updateMockVoidPin(currentPin: string, newPin: string): ApiResponse<null> {
  if (!newPin.trim()) return errorResponse("New PIN is required.");
  if (!matchesVoidPin(currentPin)) return errorResponse("Current PIN is incorrect.");
  return updateVoidPin(currentPin, newPin)
    ? { status: "success", data: null, message: "Void PIN changed successfully." }
    : errorResponse("Current PIN is incorrect.");
}
