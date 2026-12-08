import { describe, expect, it } from "vitest";
import { getNavigationForRole } from "@/lib/navigation";
import { getHomePathForRole, hasBuiltDashboard } from "@/lib/roles";
import { ROUTES } from "@/lib/routes";

describe("role navigation", () => {
  it("routes cashiers to their built dashboard and keeps inventory manager unbuilt", () => {
    expect(getHomePathForRole("cashier_pharmacist")).toBe(ROUTES.cashierHome);
    expect(hasBuiltDashboard("cashier_pharmacist")).toBe(true);
    expect(hasBuiltDashboard("inventory_manager")).toBe(false);
  });

  it("provides cashier POS navigation without exposing administrator items", () => {
    const cashierLabels = getNavigationForRole("cashier_pharmacist").map((item) => item.label);
    const adminLabels = getNavigationForRole("administrator").map((item) => item.label);

    expect(cashierLabels).toEqual([
      "Cashier",
      "Inventory",
      "New Transaction",
      "Transaction history",
    ]);
    expect(adminLabels).toContain("Settings");
    expect(adminLabels).toContain("Transaction History");
    expect(cashierLabels).not.toContain("Account Management");
  });
});
