import { ROUTES } from "@/lib/routes";

export type NavigationItem =
  | {
      label: string;
      path: string;
      isAvailable: true;
    }
  | {
      label: string;
      isAvailable: false;
      path?: never;
    };

/**
 * Defines administrator navigation and marks entries that are not implemented yet.
 *
 * @returns The administrator navigation items.
 */
export const ADMIN_NAVIGATION: readonly NavigationItem[] = [
  { label: "Dashboard", path: ROUTES.adminDashboard, isAvailable: true },
  { label: "Demand Ranking", isAvailable: false },
  { label: "Point of Sale", path: ROUTES.newTransaction, isAvailable: true },
  { label: "Transaction History", path: ROUTES.transactionHistory, isAvailable: true },
  { label: "Inventory", isAvailable: false },
  { label: "Demand Forecasting", isAvailable: false },
  { label: "Expenses and Cheque Tracker", isAvailable: false },
  { label: "AI Chatbot", isAvailable: false },
  { label: "Attendance", isAvailable: false },
  { label: "Account Management", path: ROUTES.adminAccounts, isAvailable: true },
  { label: "Settings", path: ROUTES.adminSettings, isAvailable: true },
  { label: "Audit Logs", isAvailable: false },
];
