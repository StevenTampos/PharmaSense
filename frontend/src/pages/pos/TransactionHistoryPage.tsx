import { useState } from "react";
import type { ReactElement } from "react";
import ConfirmDialog from "@/components/modal/ConfirmDialog";
import DashboardLayout from "@/components/layout/DashboardLayout";
import TransactionDetailsModal from "@/components/pos/TransactionDetailsModal";
import TransactionsTable from "@/components/pos/TransactionsTable";
import VoidTransactionModal from "@/components/pos/VoidTransactionModal";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { useAccounts } from "@/hooks/useAccounts";
import { useAuth } from "@/hooks/useAuth";
import { useTransactions } from "@/hooks/useTransactions";
import { useVoidPinSetting } from "@/hooks/useVoidPinSetting";
import { isAdministrator as isAdministratorRole, isCashierPharmacist } from "@/lib/roles";
import type { AuthUser } from "@/types/auth";
import type { Transaction } from "@/types/pos";

const FALLBACK_USER: AuthUser = {
  id: "",
  fullName: "",
  email: "",
  role: "cashier_pharmacist",
};

/**
 * Presents searchable transaction history and administrator/cashier void actions.
 *
 * @returns The transaction history page.
 */
function TransactionHistoryPage(): ReactElement {
  const { user } = useAuth();
  const {
    transactions,
    filters,
    isLoading,
    isActionLoading,
    error,
    actionError,
    selectedTransaction,
    isDetailsLoading,
    detailsError,
    setFilters,
    loadTransactions,
    loadTransaction,
    clearSelectedTransaction,
    clearActionError,
    voidSale,
  } = useTransactions(user ?? FALLBACK_USER);
  const isAdministrator = isAdministratorRole(user?.role);
  const { accounts, error: accountError } = useAccounts(isAdministrator);
  const { setting: voidPinSetting, error: voidPinError, loadSetting } = useVoidPinSetting();
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [pendingVoid, setPendingVoid] = useState<Transaction | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [localVoidError, setLocalVoidError] = useState<string | null>(null);
  const cashiers = accounts.filter((account) => isCashierPharmacist(account.role));

  function updateFilter(
    key: keyof typeof filters,
    value: (typeof filters)[keyof typeof filters],
  ): void {
    setFilters({ ...filters, [key]: value });
  }

  function handleRequestVoid(transaction: Transaction): void {
    setSuccessMessage(null);
    setLocalVoidError(null);
    clearActionError();
    if (!voidPinSetting) {
      setLocalVoidError("Void PIN settings are unavailable. Reload the setting and try again.");
      return;
    }
    setPendingVoid(transaction);
    if (voidPinSetting.required) {
      setIsPinModalOpen(true);
    }
  }

  async function handleVoidWithoutPin(): Promise<void> {
    if (!pendingVoid) return;
    const succeeded = await voidSale(pendingVoid.id);
    if (succeeded) {
      setSuccessMessage(`${pendingVoid.transactionNumber} was voided successfully.`);
      setPendingVoid(null);
    }
  }

  async function handleVoidWithPin(pin: string): Promise<void> {
    if (!pendingVoid) return;
    const transactionNumber = pendingVoid.transactionNumber;
    const succeeded = await voidSale(pendingVoid.id, pin);
    if (succeeded) {
      setSuccessMessage(`${transactionNumber} was voided successfully.`);
      setPendingVoid(null);
      setIsPinModalOpen(false);
    }
  }

  function closeVoidDialogs(): void {
    if (isActionLoading) return;
    clearActionError();
    setPendingVoid(null);
    setIsPinModalOpen(false);
  }

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-300">
              Point of Sale
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Transaction History
            </h1>
          </div>
          <div className="flex gap-3">
            <label className="sr-only" htmlFor="transaction-search">
              Search transactions
            </label>
            <input
              className="min-h-11 w-64 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
              id="transaction-search"
              onChange={(event) => updateFilter("search", event.target.value)}
              placeholder="Search transaction number"
              type="search"
              value={filters.search}
            />
            <button
              aria-expanded={isFilterOpen}
              className="rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-slate-200"
              onClick={() => setIsFilterOpen((open) => !open)}
              type="button"
            >
              Filter
            </button>
          </div>
        </div>

        {isFilterOpen && (
          <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:grid-cols-2 lg:grid-cols-4">
            <label className="flex flex-col gap-2 text-sm font-medium" htmlFor="history-date-from">
              Date from
              <input
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 dark:border-neutral-700 dark:bg-neutral-900"
                id="history-date-from"
                onChange={(event) => updateFilter("dateFrom", event.target.value)}
                type="date"
                value={filters.dateFrom}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium" htmlFor="history-date-to">
              Date to
              <input
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 dark:border-neutral-700 dark:bg-neutral-900"
                id="history-date-to"
                onChange={(event) => updateFilter("dateTo", event.target.value)}
                type="date"
                value={filters.dateTo}
              />
            </label>
            <label className="flex flex-col gap-2 text-sm font-medium" htmlFor="history-status">
              Status
              <select
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 dark:border-neutral-700 dark:bg-neutral-900"
                id="history-status"
                onChange={(event) =>
                  updateFilter("status", event.target.value as typeof filters.status)
                }
                value={filters.status}
              >
                <option value="">All statuses</option>
                <option value="completed">COMPLETED</option>
                <option value="void">VOID</option>
              </select>
            </label>
            {isAdministrator && (
              <label className="flex flex-col gap-2 text-sm font-medium" htmlFor="history-cashier">
                Cashier
                <select
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 dark:border-neutral-700 dark:bg-neutral-900"
                  id="history-cashier"
                  onChange={(event) => updateFilter("cashierId", event.target.value)}
                  value={filters.cashierId}
                >
                  <option value="">All cashiers</option>
                  {cashiers.map((cashier) => (
                    <option key={cashier.id} value={cashier.id}>
                      {cashier.firstName} {cashier.lastName}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              className="justify-self-start text-sm font-semibold text-teal-800 underline dark:text-teal-300"
              onClick={() =>
                setFilters({ search: "", status: "", dateFrom: "", dateTo: "", cashierId: "" })
              }
              type="button"
            >
              Clear filters
            </button>
          </section>
        )}

        {accountError && isAdministrator && (
          <Alert>Cashier filter could not be loaded: {accountError}</Alert>
        )}
        {voidPinError && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Alert>{voidPinError}</Alert>
            <Button className="w-auto" onClick={() => void loadSetting()}>
              Retry
            </Button>
          </div>
        )}
        {localVoidError && <Alert>{localVoidError}</Alert>}
        {actionError && !isPinModalOpen && <Alert>{actionError}</Alert>}
        {successMessage && (
          <p
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
            role="status"
          >
            {successMessage}
          </p>
        )}
        {error ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-950">
            <Alert>{error}</Alert>
            <Button
              className="mt-4 w-auto"
              disabled={isLoading}
              onClick={() => void loadTransactions()}
            >
              {isLoading ? "Loading..." : "Try again"}
            </Button>
          </section>
        ) : (
          <section
            aria-busy={isLoading}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-950"
          >
            {isLoading ? (
              <p
                aria-live="polite"
                className="flex min-h-48 items-center justify-center text-sm text-slate-500"
                role="status"
              >
                Loading transactions...
              </p>
            ) : (
              <TransactionsTable
                isAdministrator={isAdministrator}
                onView={(transaction) => void loadTransaction(transaction.id)}
                onVoid={handleRequestVoid}
                transactions={transactions}
              />
            )}
          </section>
        )}

        {detailsError && <Alert>{detailsError}</Alert>}
        {isDetailsLoading && (
          <p aria-live="polite" className="text-sm text-slate-500" role="status">
            Loading transaction details...
          </p>
        )}
      </div>

      {selectedTransaction && (
        <TransactionDetailsModal
          onClose={clearSelectedTransaction}
          transaction={selectedTransaction}
        />
      )}
      {pendingVoid && !voidPinSetting?.required && (
        <ConfirmDialog
          isConfirming={isActionLoading}
          message={`Void transaction ${pendingVoid.transactionNumber}? This action cannot be undone.`}
          onCancel={closeVoidDialogs}
          onConfirm={() => void handleVoidWithoutPin()}
          title="Confirm transaction void"
        />
      )}
      {pendingVoid && isPinModalOpen && voidPinSetting?.required && (
        <VoidTransactionModal
          error={actionError}
          isSubmitting={isActionLoading}
          onClose={closeVoidDialogs}
          onSubmit={(pin) => void handleVoidWithPin(pin)}
          transaction={pendingVoid}
        />
      )}
    </DashboardLayout>
  );
}

export default TransactionHistoryPage;
