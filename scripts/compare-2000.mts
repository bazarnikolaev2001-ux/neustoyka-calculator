import { buildGk395RateTimeline, fetchCbrRates } from "../src/lib/cbr/fetch-rates.ts";
import { calculateDocument } from "../src/lib/calculator/index.ts";
import { getRateOnDate } from "../src/lib/cbr/rate-timeline.ts";

const settings = {
  mode: "gk395" as const,
  calculationDate: "2026-06-21",
  federalDistrict: "central" as const,
  useFixedRefinancingRate: false,
  gk395DayCountMode: "calendar" as const,
};
const doc = {
  id: "1",
  debtDate: "2000-02-20",
  documentName: "Долг",
  amount: 10000,
  payments: [],
};

const { keyRates, source } = await fetchCbrRates("2000-02-20", "2026-06-21");
const rates = buildGk395RateTimeline(keyRates, { federalDistrict: "central" });
console.log("rates source:", source, "entries:", rates.length);
console.log("rate 2000-02-20:", getRateOnDate(rates, "2000-02-20"));
console.log("rate 2015-06-01:", getRateOnDate(rates, "2015-06-01"));
console.log("rate 2016-08-01:", getRateOnDate(rates, "2016-08-01"));

const r = calculateDocument(doc, settings, rates);
console.log("TOTAL penalty:", r.totalPenalty);
console.log("dogovor-urist expected: 32022.90");
console.log("diff:", Math.round((r.totalPenalty - 32022.9) * 100) / 100);
