import type { ReactElement } from "react";
import { Link } from "react-router";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { ROUTES } from "@/lib/routes";

const ACTIONS = [
  {
    label: "New Transaction",
    description: "Start a sale and process customer items.",
    path: ROUTES.newTransaction,
  },
  {
    label: "View Transactions",
    description: "Search and review completed or voided sales.",
    path: ROUTES.transactionHistory,
  },
  {
    label: "View Inventory",
    description: "Open the read-only inventory placeholder.",
    path: ROUTES.cashierInventory,
  },
] as const;

/**
 * Shows the cashier home screen and links to the POS workflows.
 *
 * @returns The cashier landing page.
 */
function CashierLandingPage(): ReactElement {
  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-300">
            Cashier workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            What would you like to do?
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">Choose an action to continue.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {ACTIONS.map((action) => (
            <Link
              className="group flex min-h-56 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-500 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-neutral-800 dark:bg-neutral-950"
              key={action.label}
              to={action.path}
            >
              <span>
                <span className="block text-xl font-bold text-slate-900 group-hover:text-teal-800 dark:text-white dark:group-hover:text-teal-300">
                  {action.label}
                </span>
                <span className="mt-3 block text-sm leading-6 text-slate-600 dark:text-slate-400">
                  {action.description}
                </span>
              </span>
              <span className="mt-6 font-semibold text-teal-800 dark:text-teal-300">Open →</span>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default CashierLandingPage;
