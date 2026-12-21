import { describe, expect, it } from "vitest";
import {
  computeMarketValueCents,
  formatMoney,
  numberToPriceScaled,
  parseAmountToCents,
  priceScaledToNumber,
  roundHalfAway,
} from "@/lib/money";

describe("parseAmountToCents", () => {
  it("parses strings and numbers without float drift", () => {
    expect(parseAmountToCents("19.99")).toBe(1999);
    expect(parseAmountToCents(0.1 + 0.2)).toBe(30);
    expect(parseAmountToCents(19.99)).toBe(1999);
    expect(parseAmountToCents(" 1200 ")).toBe(120000);
    expect(parseAmountToCents(".5")).toBe(50);
  });

  it("rounds half away from zero", () => {
    expect(parseAmountToCents(1.005)).toBe(101);
    expect(parseAmountToCents("2.675")).toBe(268);
    expect(roundHalfAway(-2.5)).toBe(-3);
    expect(roundHalfAway(2.5)).toBe(3);
  });

  it.each(["", "abc", "-5", "1,000", "1e3", "0", "0.001", NaN, Infinity, -1, 0])(
    "rejects %s",
    (input) => expect(() => parseAmountToCents(input)).toThrow(),
  );
});

describe("prices and market value", () => {
  it("scales to four decimals", () => {
    expect(numberToPriceScaled(123.45678)).toBe(1234568);
    expect(priceScaledToNumber(1234568)).toBeCloseTo(123.4568, 4);
  });

  it("computes value in cents with FX", () => {
    expect(computeMarketValueCents(10, 1_500_000)).toBe(150000);
    expect(computeMarketValueCents(10, 1_500_000, 0.9)).toBe(135000);
    expect(computeMarketValueCents(1.5, 10_050)).toBe(151);
    expect(computeMarketValueCents(1.5, -10_050)).toBe(-151);
    expect(computeMarketValueCents(0, 1_500_000)).toBe(0);
  });
});

describe("formatMoney", () => {
  it("formats cents in the given currency", () => {
    expect(formatMoney(123456, "USD")).toContain("1");
    expect(formatMoney(123456, "USD")).toMatch(/234[.,]56/);
    expect(formatMoney(50000, "JPY")).toMatch(/500(?![.,]\d)/);
  });
});
