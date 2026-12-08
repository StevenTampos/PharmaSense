import type { ReactElement } from "react";
import PlaceholderPanel from "@/components/dashboard/PlaceholderPanel";
import DashboardLayout from "@/components/layout/DashboardLayout";

/**
 * Shows the planned, read-only cashier inventory screen placeholder.
 *
 * @returns The inventory placeholder page.
 */
function InventoryViewPlaceholderPage(): ReactElement {
  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Inventory
        </h1>
        <PlaceholderPanel title="Inventory view — coming in Sprint 3" />
      </div>
    </DashboardLayout>
  );
}

export default InventoryViewPlaceholderPage;
