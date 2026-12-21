import { describe, expect, it } from "vitest";
import { advanceDueDate, dueStatus, summarizeRules, toAnnualCents, toMonthlyEquivalentCents } from "@/lib/recurring";

describe("advanceDueDate", () => {
  it("adds fixed days across month, year and DST boundaries", () => {
    expect(advanceDueDate("2026-12-28", "weekly", 28)).toBe("2027-01-04");
    expect(advanceDueDate("2026-03-25", "biweekly", 25)).toBe("2026-04-08");
  });

  it("keeps the anchor day through short months", () => {
    const feb = advanceDueDate("2026-01-31", "monthly", 31);
    expect(feb).toBe("2026-02-28");
    expect(advanceDueDate(feb, "monthly", 31)).toBe("2026-03-31");
    expect(advanceDueDate("2026-03-31", "monthly", 31)).toBe("2026-04-30");
  });

  it("handles quarterly clamping and year wrap", () => {
    expect(advanceDueDate("2026-11-30", "quarterly", 30)).toBe("2027-02-28");
    expect(advanceDueDate("2027-02-28", "quarterly", 30)).toBe("2027-05-30");
  });

  it("handles leap days", () => {
    expect(advanceDueDate("2028-02-29", "yearly", 29)).toBe("2029-02-28");
    expect(advanceDueDate("2031-02-28", "yearly", 29)).toBe("2032-02-29");
    expect(advanceDueDate("2028-01-31", "monthly", 31)).toBe("2028-02-29");
  });
});

describe("equivalents", () => {
  it("normalizes to a month", () => {
    expect(toMonthlyEquivalentCents(1000, "weekly")).toBe(4333);
    expect(toMonthlyEquivalentCents(1000, "biweekly")).toBe(2167);
    expect(toMonthlyEquivalentCents(1000, "monthly")).toBe(1000);
    expect(toMonthlyEquivalentCents(1000, "quarterly")).toBe(333);
    expect(toMonthlyEquivalentCents(1000, "yearly")).toBe(83);
  });

  it("annualizes exactly", () => {
    expect(toAnnualCents(1000, "yearly")).toBe(1000);
    expect(toAnnualCents(1000, "weekly")).toBe(52000);
  });

  it("summarizes active rules only", () => {
    const base = { frequency: "monthly" as const, status: "active" as const, isSubscription: false };
    expect(
      summarizeRules([
        { ...base, type: "expense", amountCents: 100000 },
        { ...base, type: "expense", amountCents: 1500, isSubscription: true },
        { ...base, type: "expense", amountCents: 9999, status: "paused" },
        { ...base, type: "income", amountCents: 300000 },
      ]),
    ).toEqual({
      totalMonthlyExpensesCents: 101500,
      totalAnnualExpensesCents: 1218000,
      totalMonthlySubscriptionsCents: 1500,
      totalMonthlyIncomeCents: 300000,
    });
  });
});

describe("dueStatus", () => {
  const today = "2026-12-21";
  it.each([
    ["2026-12-20", "overdue"],
    ["2026-12-21", "due_today"],
    ["2026-12-22", "due_soon"],
    ["2026-12-28", "due_soon"],
    ["2026-12-29", "upcoming"],
    ["2027-01-20", "upcoming"],
    ["2027-01-21", "later"],
  ])("%s is %s", (date, status) => expect(dueStatus(date, today)).toBe(status));
});
