import { MOCK_TRANSACTIONS } from "@/mocks/mockTransactions";
import type { Transaction, TransactionStatus } from "@/types/pos";

let transactions = MOCK_TRANSACTIONS.map((transaction) => ({
  ...transaction,
  items: transaction.items.map((item) => ({ ...item })),
}));
let transactionSequence = transactions.length;

/**
 * Reads a detached copy of transactions from the in-memory POS store.
 *
 * @returns A copy of all stored transactions.
 */
export function readTransactions(): Transaction[] {
  return transactions.map((transaction) => ({
    ...transaction,
    items: transaction.items.map((item) => ({ ...item })),
  }));
}

/**
 * Adds a transaction to the in-memory POS store and returns its assigned sequence.
 *
 * @param transaction - Transaction to store.
 * @returns The stored transaction with a generated ID and number.
 */
export function addTransaction(
  transaction: Omit<Transaction, "id" | "transactionNumber">,
): Transaction {
  transactionSequence += 1;
  const storedTransaction: Transaction = {
    ...transaction,
    id: `mock-transaction-${String(transactionSequence).padStart(3, "0")}`,
    transactionNumber: `POS-${String(1001 + transactionSequence - 1).padStart(6, "0")}`,
    items: transaction.items.map((item) => ({ ...item })),
  };
  transactions = [storedTransaction, ...transactions];
  return storedTransaction;
}

/**
 * Finds one stored transaction by its ID.
 *
 * @param transactionId - Transaction identifier.
 * @returns A detached transaction copy, or null when not found.
 */
export function findTransaction(transactionId: string): Transaction | null {
  const transaction = transactions.find((candidate) => candidate.id === transactionId);
  return transaction
    ? { ...transaction, items: transaction.items.map((item) => ({ ...item })) }
    : null;
}

/**
 * Changes a transaction status in the in-memory POS store.
 *
 * @param transactionId - Transaction identifier.
 * @param status - Replacement status.
 * @returns The updated transaction, or null when it does not exist.
 */
export function updateTransactionStatus(
  transactionId: string,
  status: TransactionStatus,
): Transaction | null {
  const transaction = transactions.find((candidate) => candidate.id === transactionId);
  if (!transaction) {
    return null;
  }

  transaction.status = status;
  return findTransaction(transactionId);
}
