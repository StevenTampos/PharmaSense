import type { ReactElement } from "react";
import type { AccountStatus } from "@/types/account";
import type { TransactionStatus } from "@/types/pos";

interface StatusBadgeProps {
  status: AccountStatus | TransactionStatus;
}

/**
 * Displays account or transaction status with a color paired with its text label.
 *
 * @param props - Account status.
 * @returns A status badge.
 */
function StatusBadge({ status }: StatusBadgeProps): ReactElement {
  const isActive = status === "active";
  const isCompleted = status === "completed";
  const isPositive = isActive || isCompleted;
  const label = isActive
    ? "Active"
    : status === "inactive"
      ? "Inactive"
      : isCompleted
        ? "COMPLETED"
        : "VOID";

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
        isPositive
          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
          : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
      }`}
    >
      {label}
    </span>
  );
}

export default StatusBadge;
