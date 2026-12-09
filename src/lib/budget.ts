/** Budget totals: cost is stored as a decimal string; totals are per currency. */

export type CostedActivity = { cost: string | null; currency: string };

function parseCost(cost: string | null): number {
  if (!cost) return 0;
  const value = Number(cost);
  return Number.isFinite(value) ? value : 0;
}

/** Total cost per currency code, e.g. { USD: 42.5 }. */
export function totalsByCurrency(activities: CostedActivity[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const activity of activities) {
    const amount = parseCost(activity.cost);
    if (amount === 0) continue;
    totals[activity.currency] = (totals[activity.currency] ?? 0) + amount;
  }
  return totals;
}

/** Format totals as "USD 42.50 · EUR 10.00" (sorted by currency code). */
export function formatTotals(activities: CostedActivity[]): string {
  const totals = totalsByCurrency(activities);
  return Object.entries(totals)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, amount]) => `${currency} ${amount.toFixed(2)}`)
    .join(" · ");
}

/** Grand total across all activities and currencies. */
export function totalAmount(activities: CostedActivity[]): number {
  return activities.reduce((sum, activity) => sum + parseCost(activity.cost), 0);
}

/**
 * The total budget as a single amount: "NZD 123.45" when every cost uses one
 * currency, otherwise the plain summed amount (e.g. "123.45"). Empty string
 * when no costs are set.
 */
export function formatTotalBudget(activities: CostedActivity[]): string {
  const currencies = Object.keys(totalsByCurrency(activities));
  if (currencies.length === 0) return "";
  const amount = totalAmount(activities).toFixed(2);
  return currencies.length === 1 ? `${currencies[0]} ${amount}` : amount;
}
