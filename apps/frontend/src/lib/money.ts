export function formatMoney(value: number, currency = "PHP") {
  const format = (code: string) =>
    new Intl.NumberFormat("en-PH", { style: "currency", currency: code, minimumFractionDigits: 2 }).format(value);

  try {
    return format(currency);
  } catch {
    // A mistyped currency code in Settings should not break the till.
    return format("PHP");
  }
}

/** Notes a guest is likely to hand over for this total, smallest first. */
export function suggestTender(total: number) {
  const roundUp = (step: number) => Math.ceil(total / step) * step;
  return [...new Set([50, 100, 500, 1000].map(roundUp))].filter((amount) => amount > total).slice(0, 4);
}
