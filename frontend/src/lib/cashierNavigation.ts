import type { NavigationItem } from "@/lib/adminNavigation";
import { ROUTES } from "@/lib/routes";

/**
 * Defines cashier navigation items and their available destinations.
 *
 * @returns The cashier navigation items.
 */
export const CASHIER_NAVIGATION: readonly NavigationItem[] = [
  { label: "Cashier", path: ROUTES.cashierHome, isAvailable: true },
  { label: "Inventory", path: ROUTES.cashierInventory, isAvailable: true },
  { label: "New Transaction", path: ROUTES.newTransaction, isAvailable: true },
  { label: "Transaction history", path: ROUTES.transactionHistory, isAvailable: true },
];
