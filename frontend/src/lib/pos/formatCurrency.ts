const CURRENCY_FORMATTER = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

/**
 * Formats a numeric amount as Philippine pesos.
 *
 * @param amount - Amount to format.
 * @returns A currency string with two decimal places.
 */
export function formatPosCurrency(amount: number): string {
  return CURRENCY_FORMATTER.format(amount);
}
