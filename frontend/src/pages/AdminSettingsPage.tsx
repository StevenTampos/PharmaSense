import { useState } from "react";
import type { ReactElement } from "react";
import ChangeVoidPinModal from "@/components/pos/ChangeVoidPinModal";
import DashboardLayout from "@/components/layout/DashboardLayout";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { useVoidPinSetting } from "@/hooks/useVoidPinSetting";

/**
 * Provides administrator settings for the transaction void PIN requirement.
 *
 * @returns The administrator settings page.
 */
function AdminSettingsPage(): ReactElement {
  const {
    setting,
    isLoading,
    isSaving,
    error,
    successMessage,
    loadSetting,
    updateRequirement,
    updatePin,
    clearMessages,
  } = useVoidPinSetting();
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);

  async function handlePinChange(currentPin: string, newPin: string): Promise<boolean> {
    const response = await updatePin(currentPin, newPin);
    return response.status === "success";
  }

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-300">
            Administrator
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Settings
          </h1>
        </div>
        {error && (
          <div className="flex flex-wrap items-center gap-3">
            <Alert>{error}</Alert>
            <Button className="w-auto" disabled={isLoading} onClick={() => void loadSetting()}>
              Retry
            </Button>
          </div>
        )}
        {successMessage && (
          <p
            className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
            role="status"
          >
            {successMessage}
          </p>
        )}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal-800 dark:text-teal-300">
            Sales
          </p>
          <h2 className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
            Transaction void security
          </h2>
          {isLoading ? (
            <p aria-live="polite" className="mt-5 text-sm text-slate-500" role="status">
              Loading settings...
            </p>
          ) : setting ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-5">
              <label className="flex items-center gap-3 text-sm font-medium text-slate-800 dark:text-slate-100">
                <input
                  checked={setting.required}
                  disabled={isSaving}
                  onChange={(event) => void updateRequirement(event.target.checked)}
                  type="checkbox"
                />
                Require Void PIN
              </label>
              <Button
                className="w-auto"
                disabled={isSaving}
                onClick={() => {
                  clearMessages();
                  setIsPinModalOpen(true);
                }}
              >
                Change Void PIN
              </Button>
            </div>
          ) : (
            <p className="mt-5 text-sm text-slate-500">Void PIN settings are unavailable.</p>
          )}
        </section>
      </div>
      {isPinModalOpen && (
        <ChangeVoidPinModal
          error={error}
          isSaving={isSaving}
          onClose={() => setIsPinModalOpen(false)}
          onSubmit={handlePinChange}
        />
      )}
    </DashboardLayout>
  );
}

export default AdminSettingsPage;
