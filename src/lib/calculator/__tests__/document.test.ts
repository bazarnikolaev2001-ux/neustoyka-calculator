import { describe, expect, it } from "vitest";
import {
  calculateDocument,
  getFirstPenaltyDate,
} from "@/lib/calculator";
import { FALLBACK_CBR_RATES } from "@/lib/cbr/fetch-rates";
import { buildGk395RateTimeline } from "@/lib/cbr/gk395-timeline";
import type { CalculationSettings, DebtDocument } from "@/lib/types";

const rates = buildGk395RateTimeline(FALLBACK_CBR_RATES, {
  federalDistrict: "central",
});

describe("getFirstPenaltyDate", () => {
  it("учитывает календарную отсрочку", () => {
    const date = getFirstPenaltyDate("2024-01-01", {
      mode: "gk395",
      calculationDate: "2024-03-01",
      useDeferral: true,
      deferralDays: 30,
      deferralDayCountMode: "calendar",
    });
    expect(date).toBe("2024-02-01");
  });

  it("без отсрочки начинает со следующего дня", () => {
    const date = getFirstPenaltyDate("2024-01-01", {
      mode: "gk395",
      calculationDate: "2024-03-01",
      useDeferral: false,
    });
    expect(date).toBe("2024-01-02");
  });
});

describe("calculateDocument", () => {
  it("считает договорную неустойку с платежом в середине периода", () => {
    const doc: DebtDocument = {
      id: "1",
      debtDate: "2024-01-01",
      documentName: "УПД",
      amount: 100_000,
      payments: [
        {
          id: "p1",
          date: "2024-01-15",
          amount: 40_000,
          documentRef: "пп1",
        },
      ],
    };
    const settings: CalculationSettings = {
      mode: "contract",
      calculationDate: "2024-01-31",
      contractDailyPercent: 0.1,
    };

    const result = calculateDocument(doc, settings, []);
    expect(result.totalPenalty).toBe(2360);
    expect(result.rows.filter((r) => r.kind === "period")).toHaveLength(2);
    expect(result.rows.some((r) => r.kind === "payment")).toBe(true);
  });

  it("засчитывает предоплату с даты реализации", () => {
    const doc: DebtDocument = {
      id: "1",
      debtDate: "2024-02-01",
      documentName: "УПД",
      amount: 10_000,
      payments: [
        {
          id: "p1",
          date: "2024-02-01",
          amount: 10_000,
          documentRef: "предоплата",
          isPrepayment: true,
        },
      ],
    };
    const settings: CalculationSettings = {
      mode: "contract",
      calculationDate: "2024-03-01",
      contractDailyPercent: 1,
    };

    const result = calculateDocument(doc, settings, []);
    expect(result.totalPenalty).toBe(0);
    expect(result.rows.filter((r) => r.kind === "period")).toHaveLength(0);
  });

  it("учитывает отсрочку при ст. 395", () => {
    const doc: DebtDocument = {
      id: "1",
      debtDate: "2024-01-01",
      documentName: "УПД",
      amount: 100_000,
      payments: [],
    };
    const settings: CalculationSettings = {
      mode: "gk395",
      calculationDate: "2024-01-10",
      useDeferral: true,
      deferralDays: 30,
      deferralDayCountMode: "calendar",
      gk395DayCountMode: "calendar",
    };

    const result = calculateDocument(doc, settings, rates);
    // первый день начисления — 2024-02-01, расчёт на 2024-01-10 → периодов нет
    expect(result.totalPenalty).toBe(0);
  });

  it("regression: долг с 2000-02-20 на fallback-ставках", () => {
    // dogovor-urist ≈ 32022.90; на резервных ставках фиксируем фактический baseline
    const doc: DebtDocument = {
      id: "1",
      debtDate: "2000-02-20",
      documentName: "Долг",
      amount: 10_000,
      payments: [],
    };
    const settings: CalculationSettings = {
      mode: "gk395",
      calculationDate: "2026-06-21",
      federalDistrict: "central",
      useFixedRefinancingRate: false,
      gk395DayCountMode: "calendar",
    };

    const result = calculateDocument(doc, settings, rates);
    expect(result.totalPenalty).toBe(31933.36);
  });
});
