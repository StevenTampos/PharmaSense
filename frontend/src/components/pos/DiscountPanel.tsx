import type { ReactElement } from "react";
import type { DiscountInput, DiscountType } from "@/types/pos";

interface DiscountPanelProps {
  discount: DiscountInput;
  isValidating: boolean;
  validationError: string | null;
  validationMessage: string | null;
  onChange: (discount: Partial<DiscountInput>) => void;
  onValidateId: () => void;
}

/**
 * Collects discount identification and BNPC weekly usage before adding cart items.
 *
 * @param props - Discount values, validation state, and actions.
 * @returns The discount entry panel.
 */
function DiscountPanel({
  discount,
  isValidating,
  validationError,
  validationMessage,
  onChange,
  onValidateId,
}: DiscountPanelProps): ReactElement {
  function handleTypeChange(type: DiscountType): void {
    onChange({
      type,
      idNumber: type === "none" ? "" : discount.idNumber,
      purchaseBooklet: type === "pwd" ? discount.purchaseBooklet : "",
      prescriptionPresented: type === "pwd" ? discount.prescriptionPresented : false,
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-white">SC/PWD Discount</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Discount estimates update the totals. Final eligibility is verified by the backend.
        </p>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label
          className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
          htmlFor="pos-discount-type"
        >
          Discount type
          <select
            className="rounded-lg border border-slate-300 bg-white px-3 py-3 text-slate-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
            id="pos-discount-type"
            onChange={(event) => handleTypeChange(event.target.value as DiscountType)}
            value={discount.type}
          >
            <option value="none">None</option>
            <option value="senior">Senior Citizen</option>
            <option value="pwd">PWD</option>
          </select>
        </label>
        <label
          className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
          htmlFor="bnpc-weekly-used"
        >
          BNPC weekly amount-used
          <input
            className="rounded-lg border border-slate-300 bg-white px-3 py-3 text-slate-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
            id="bnpc-weekly-used"
            min="0"
            onChange={(event) =>
              onChange({ bnpcWeeklyAmountUsed: Number(event.target.value) || 0 })
            }
            type="number"
            value={discount.bnpcWeeklyAmountUsed}
          />
        </label>
        {discount.type !== "none" && (
          <>
            <label
              className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
              htmlFor="discount-id-number"
            >
              ID number
              <input
                className="rounded-lg border border-slate-300 bg-white px-3 py-3 text-slate-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                id="discount-id-number"
                onChange={(event) => onChange({ idNumber: event.target.value })}
                required
                value={discount.idNumber}
              />
            </label>
            <div className="flex items-end">
              <button
                className="rounded-lg border border-teal-700 px-4 py-3 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60 dark:text-teal-300 dark:hover:bg-teal-950"
                disabled={!discount.idNumber.trim() || isValidating}
                onClick={onValidateId}
                type="button"
              >
                {isValidating ? "Validating..." : "Validate ID"}
              </button>
            </div>
          </>
        )}
        {discount.type === "pwd" && (
          <>
            <label
              className="flex flex-col gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"
              htmlFor="pwd-booklet"
            >
              Purchase booklet
              <input
                className="rounded-lg border border-slate-300 bg-white px-3 py-3 text-slate-900 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                id="pwd-booklet"
                onChange={(event) => onChange({ purchaseBooklet: event.target.value })}
                value={discount.purchaseBooklet}
              />
            </label>
            <label className="flex items-center gap-3 self-end pb-3 text-sm text-slate-700 dark:text-slate-200">
              <input
                checked={discount.prescriptionPresented}
                onChange={(event) => onChange({ prescriptionPresented: event.target.checked })}
                type="checkbox"
              />
              Prescription presented
            </label>
          </>
        )}
      </div>
      {validationError && (
        <p className="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">
          {validationError}
        </p>
      )}
      {validationMessage && (
        <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-300" role="status">
          {validationMessage}
        </p>
      )}
    </section>
  );
}

export default DiscountPanel;
