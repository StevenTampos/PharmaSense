import type { ReactElement } from "react";
import { formatPosCurrency } from "@/lib/pos/formatCurrency";

interface ChangeDisplayProps {
  total: number;
  receivedAmount: string;
}

/**
 * Displays live change due based on the entered received amount.
 *
 * @param props - Total due and current received amount.
 * @returns A highlighted change amount.
 */
function ChangeDisplay({ total, receivedAmount }: ChangeDisplayProps): ReactElement {
  const received = Number(receivedAmount);
  const change = Number.isFinite(received) ? Math.max(0, received - total) : 0;

  return (
    <section className="rounded-2xl bg-teal-50 p-5 dark:bg-teal-950/40">
      <p className="text-sm font-medium text-teal-900 dark:text-teal-100">Change</p>
      <p className="mt-1 text-3xl font-bold text-teal-800 dark:text-teal-200">
        {formatPosCurrency(change)}
      </p>
    </section>
  );
}

export default ChangeDisplay;
