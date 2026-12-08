import { useState } from "react";
import type { FormEvent, ReactElement } from "react";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Modal from "@/components/modal/Modal";
import PasswordField from "@/components/ui/PasswordField";

interface ChangeVoidPinModalProps {
  isSaving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (currentPin: string, newPin: string) => Promise<boolean>;
}

/**
 * Collects and confirms a replacement Void PIN.
 *
 * @param props - Request state and close/submit actions.
 * @returns The change PIN form modal.
 */
function ChangeVoidPinModal({
  isSaving,
  error,
  onClose,
  onSubmit,
}: ChangeVoidPinModalProps): ReactElement {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!currentPin.trim() || !newPin.trim() || !confirmation.trim()) {
      setFieldError("All PIN fields are required.");
      return;
    }
    if (newPin !== confirmation) {
      setFieldError("New PIN and confirmation do not match.");
      return;
    }
    setFieldError(null);
    const succeeded = await onSubmit(currentPin, newPin);
    if (succeeded) onClose();
  }

  return (
    <Modal isCloseDisabled={isSaving} onClose={onClose} title="Change Void PIN">
      <form className="flex flex-col gap-4" onSubmit={(event) => void handleSubmit(event)}>
        <PasswordField
          autoComplete="current-password"
          canToggleVisibility={false}
          id="current-void-pin"
          inputMode="numeric"
          label="Enter current PIN"
          onChange={(event) => setCurrentPin(event.target.value)}
          value={currentPin}
        />
        <PasswordField
          autoComplete="new-password"
          canToggleVisibility={false}
          id="new-void-pin"
          inputMode="numeric"
          label="Enter new PIN"
          onChange={(event) => setNewPin(event.target.value)}
          value={newPin}
        />
        <PasswordField
          autoComplete="new-password"
          canToggleVisibility={false}
          id="confirm-new-void-pin"
          inputMode="numeric"
          label="Confirm new PIN"
          onChange={(event) => setConfirmation(event.target.value)}
          value={confirmation}
        />
        {(fieldError || error) && <Alert>{fieldError || error}</Alert>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold dark:border-neutral-700"
            disabled={isSaving}
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>
          <Button className="sm:w-auto" disabled={isSaving} type="submit">
            {isSaving ? "Saving..." : "Change PIN"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default ChangeVoidPinModal;
