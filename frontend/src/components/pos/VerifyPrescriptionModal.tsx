import { useState } from "react";
import type { ReactElement } from "react";
import Modal from "@/components/modal/Modal";
import Button from "@/components/ui/Button";

interface VerifyPrescriptionModalProps {
  onClose: () => void;
  onProceed: () => void;
}

/**
 * Requires cashier confirmation that prescription details were checked.
 *
 * @param props - Close and proceed actions.
 * @returns The prescription verification dialog.
 */
function VerifyPrescriptionModal({
  onClose,
  onProceed,
}: VerifyPrescriptionModalProps): ReactElement {
  const [isVerified, setIsVerified] = useState(false);

  return (
    <Modal onClose={onClose} title="Verify Prescription">
      <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
        Review the prescription and confirm that it is valid before continuing. Prescription details
        are not stored with this transaction.
      </p>
      <label className="mt-5 flex items-start gap-3 text-sm text-slate-800 dark:text-slate-100">
        <input
          checked={isVerified}
          className="mt-1"
          onChange={(event) => setIsVerified(event.target.checked)}
          type="checkbox"
        />
        Prescription has been verified
      </label>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button
          className="rounded-lg bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800"
          onClick={onClose}
          type="button"
        >
          Return to cart
        </button>
        <Button className="sm:w-auto" disabled={!isVerified} onClick={onProceed}>
          Proceed to Payment
        </Button>
      </div>
    </Modal>
  );
}

export default VerifyPrescriptionModal;
