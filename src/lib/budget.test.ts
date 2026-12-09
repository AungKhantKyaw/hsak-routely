import { describe, expect, it } from "vitest";
import { formatTotalBudget, formatTotals, totalAmount, totalsByCurrency } from "@/lib/budget";

describe("totalsByCurrency", () => {
  it("sums per currency and ignores nulls", () => {
    const totals = totalsByCurrency([
      { cost: "10.50", currency: "USD" },
      { cost: "2.50", currency: "USD" },
      { cost: null, currency: "USD" },
      { cost: "5", currency: "EUR" },
      { cost: "not-a-number", currency: "EUR" },
    ]);
    expect(totals).toEqual({ USD: 13, EUR: 5 });
  });

  it("returns empty for no costs", () => {
    expect(totalsByCurrency([])).toEqual({});
    expect(formatTotals([{ cost: null, currency: "USD" }])).toBe("");
  });
});

describe("formatTotals", () => {
  it("formats sorted currency totals", () => {
    expect(
      formatTotals([
        { cost: "10.5", currency: "USD" },
        { cost: "7.25", currency: "EUR" },
      ]),
    ).toBe("EUR 7.25 · USD 10.50");
  });
});

describe("totalAmount / formatTotalBudget", () => {
  it("sums every activity into one grand total", () => {
    const activities = [
      { cost: "100", currency: "NZD" },
      { cost: "25.50", currency: "NZD" },
      { cost: null, currency: "NZD" },
    ];
    expect(totalAmount(activities)).toBe(125.5);
    expect(formatTotalBudget(activities)).toBe("NZD 125.50");
  });

  it("returns a plain summed amount across currencies", () => {
    expect(
      formatTotalBudget([
        { cost: "10", currency: "USD" },
        { cost: "7.25", currency: "EUR" },
      ]),
    ).toBe("17.25");
  });

  it("is empty when no costs are set", () => {
    expect(totalAmount([])).toBe(0);
    expect(formatTotalBudget([{ cost: null, currency: "USD" }])).toBe("");
  });
});
