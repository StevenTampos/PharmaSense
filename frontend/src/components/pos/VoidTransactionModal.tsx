import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Modal from "@/components/modal/Modal";
import PasswordField from "@/components/ui/PasswordField";
import type { Transaction } from "@/types/pos";

interface VoidTransactionModalProps {
  transaction: Transaction;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (pin: string) => void;
}

/**
 * Collects a masked PIN to authorize voiding a completed transaction.
 *
 * @param props - Transaction, request state, and submit/close actions.
 * @returns The void PIN dialog.
 */
function VoidTransactionModal({
  transaction,
  isSubmitting,
  error,
  onClose,
  onSubmit,
}: VoidTransactionModalProps): ReactElement {
  const [pin, setPin] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!pin.trim()) {
      setFieldError("Void PIN is required.");
      return;
    }
    setFieldError(null);
    onSubmit(pin);
  }

  return (
    <Modal isCloseDisabled={isSubmitting} onClose={onClose} title="Void transaction">
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Enter the Void PIN to void {transaction.transactionNumber}. This action will be recorded.
      </p>
      <form className="mt-5 flex flex-col gap-4" onSubmit={handleSubmit}>
        <PasswordField
          autoComplete="off"
          canToggleVisibility={false}
          id="void-pin"
          inputMode="numeric"
          label="Void PIN"
          onChange={(event) => setPin(event.target.value)}
          value={pin}
        />
        {(fieldError || error) && <Alert>{fieldError || error}</Alert>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold dark:border-neutral-700"
            disabled={isSubmitting}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <Button className="sm:w-auto" disabled={isSubmitting} type="submit">
            {isSubmitting ? "Voiding..." : "Confirm void"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default VoidTransactionModal;
