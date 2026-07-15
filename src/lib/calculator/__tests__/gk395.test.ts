import { describe, expect, it } from "vitest";
import { calcContractPeriod, calcGk395WithRates } from "@/lib/calculator/gk395";
import { FALLBACK_CBR_RATES } from "@/lib/cbr/fetch-rates";
import { buildGk395RateTimeline } from "@/lib/cbr/gk395-timeline";
import { countDaysBank360 } from "@/lib/format";

const rates = buildGk395RateTimeline(FALLBACK_CBR_RATES, {
  federalDistrict: "central",
});

describe("calcContractPeriod", () => {
  it("считает неустойку по договору за включительные дни", () => {
    const row = calcContractPeriod(100_000, "2024-01-01", "2024-01-10", 0.1);
    expect(row.days).toBe(10);
    expect(row.penalty).toBe(1000);
    expect(row.rate).toBe(0.1);
  });
});

describe("calcGk395WithRates", () => {
  it("считает период по календарным дням с делителем года", () => {
    const rows = calcGk395WithRates(
      100_000,
      "2024-01-01",
      "2024-01-10",
      rates,
      {
        debtDate: "2023-12-01",
        useFixedRefinancingRate: false,
        gk395DayCountMode: "calendar",
      }
    );

    expect(rows).toHaveLength(1);
    expect(rows[0].days).toBe(10);
    expect(rows[0].rate).toBe(16);
    expect(rows[0].penalty).toBe(437.16);
    expect(rows[0].formula).toContain("/ 366");
  });

  it("разбивает период при смене ключевой ставки", () => {
    const rows = calcGk395WithRates(
      100_000,
      "2025-09-10",
      "2025-09-20",
      rates,
      {
        debtDate: "2025-01-01",
        gk395DayCountMode: "calendar",
      }
    );

    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({
      from: "2025-09-10",
      to: "2025-09-14",
      rate: 20,
      days: 5,
      penalty: 273.97,
    });
    expect(rows[1]).toMatchObject({
      from: "2025-09-15",
      to: "2025-09-20",
      rate: 17,
      days: 6,
      penalty: 279.45,
    });
  });

  it("считает bank360 с делителем 360", () => {
    expect(countDaysBank360("2024-01-01", "2024-01-31")).toBe(30);

    const rows = calcGk395WithRates(
      100_000,
      "2024-01-01",
      "2024-01-31",
      rates,
      {
        debtDate: "2023-12-01",
        gk395DayCountMode: "bank360",
      }
    );

    expect(rows).toHaveLength(1);
    expect(rows[0].days).toBe(30);
    expect(rows[0].formula).toContain("/ 360");
    expect(rows[0].penalty).toBe(1333.33);
  });
});
