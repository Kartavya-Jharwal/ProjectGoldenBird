import { fairValueWealth, type FinanceBook } from "./finance-book-model";

/** Group the same non-overlapping positions as the prepared portfolio. Forecast amounts already include budgets. */
export function financialPicture(book: FinanceBook, shock: number, pace: number) {
  const wealth = fairValueWealth(book);
  if (wealth.errors.length) throw Error(wealth.errors.join(" "));
  const buckets = new Map<string, number>();
  let change = 0;
  for (const p of wealth.positions) {
    const delta = p.category === "listed" ? (p.value * shock) / 100 : 0;
    change += delta;
    const label =
      p.category === "operating-business"
        ? "Operating business"
        : p.category === "listed"
          ? "Listed investments"
          : p.category === "cash"
            ? "Cash"
            : p.category === "receivable"
              ? "Receivables"
              : p.category === "operating"
                ? "Operating assets"
                : "Private holdings";
    buckets.set(label, (buckets.get(label) ?? 0) + p.value + delta);
  }
  const eligible = book.forecast.filter((r) => book.wealthOwnerIds.includes(r.entity));
  const months = [...new Set(eligible.map((r) => r.month))].sort().slice(0, 12);
  const spending =
    eligible
      .filter((r) => months.includes(r.month))
      .reduce(
        (sum, r) =>
          sum +
          (r.distributions + r.philanthropy + r.ventures) *
            book.fx.find((f) => f.currency === r.currency)!.closing,
        0,
      ) * pace;
  const capital = wealth.grossAum + change;
  const rows = [...buckets].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  return {
    rows,
    total: capital,
    capital,
    currency: book.currency,
    spending,
    change,
    asOf: book.asOf,
    months: months.length,
    concentration: capital > 0 ? (wealth.business / capital) * 100 : 0,
    liquidYears: spending > 0 && months.length === 12 ? (wealth.liquidAssets + change) / spending : null,
  };
}
