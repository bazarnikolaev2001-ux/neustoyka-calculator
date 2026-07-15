import { describe, expect, it } from "vitest";
import { FALLBACK_CBR_RATES } from "@/lib/cbr/fetch-rates";
import { buildGk395RateTimeline } from "@/lib/cbr/gk395-timeline";
import { getRateOnDate } from "@/lib/cbr/rate-timeline";

describe("buildGk395RateTimeline + getRateOnDate", () => {
  const rates = buildGk395RateTimeline(FALLBACK_CBR_RATES, {
    federalDistrict: "central",
  });

  it("покрывает ключевые даты шкалы ст. 395 на резервных ставках", () => {
    const checks: [string, number][] = [
      ["2010-06-01", 7.75],
      ["2012-01-01", 8],
      ["2014-06-01", 8.25],
      ["2015-05-31", 8.25],
      ["2015-06-01", 11.8],
      ["2015-06-16", 11.7],
      ["2016-07-15", 7.52],
      ["2016-08-01", 10.5],
      ["2025-06-27", 20],
      ["2025-09-15", 17],
      // на fallback между 20% и 17% нет промежуточной 18% (есть только в live CBR)
      ["2025-09-14", 20],
      ["2025-12-19", 16.5],
      ["2025-12-30", 16],
    ];

    for (const [date, expected] of checks) {
      expect(getRateOnDate(rates, date), date).toBe(expected);
    }
  });
});
