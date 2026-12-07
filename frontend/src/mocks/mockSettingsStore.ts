import type { VoidPinSetting } from "@/types/pos";

let voidPinSetting: VoidPinSetting = { required: true };
let voidPin = "1234";

/**
 * Reads the current in-memory void PIN requirement.
 *
 * @returns A copy of the setting.
 */
export function readVoidPinSetting(): VoidPinSetting {
  return { ...voidPinSetting };
}

/**
 * Updates whether mock transaction voids require a PIN.
 *
 * @param required - Whether a PIN is required.
 * @returns The updated setting.
 */
export function updateVoidPinRequirement(required: boolean): VoidPinSetting {
  voidPinSetting = { required };
  return readVoidPinSetting();
}

/**
 * Changes the mock void PIN after checking the current PIN.
 *
 * @param currentPin - PIN currently configured.
 * @param newPin - Replacement PIN.
 * @returns Whether the current PIN matched.
 */
export function updateVoidPin(currentPin: string, newPin: string): boolean {
  if (currentPin !== voidPin) {
    return false;
  }

  voidPin = newPin;
  return true;
}

/**
 * Checks a supplied PIN against the current mock void PIN.
 *
 * @param pin - PIN to check.
 * @returns Whether the PIN matches.
 */
export function matchesVoidPin(pin: string): boolean {
  return pin === voidPin;
}
