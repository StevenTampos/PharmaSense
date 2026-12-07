import { ADMIN_NAVIGATION, type NavigationItem } from "@/lib/adminNavigation";
import { CASHIER_NAVIGATION } from "@/lib/cashierNavigation";
import type { UserRole } from "@/types/account";

/**
 * Selects navigation entries appropriate to an authenticated role.
 *
 * @param role - Current user's role.
 * @returns The role-specific navigation entries.
 */
export function getNavigationForRole(role: UserRole): readonly NavigationItem[] {
  if (role === "cashier_pharmacist") {
    return CASHIER_NAVIGATION;
  }
  return role === "administrator" ? ADMIN_NAVIGATION : [];
}
