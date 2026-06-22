import { buildGk395RateTimeline, fetchCbrRates } from "../src/lib/cbr/fetch-rates.ts";
import { getRateOnDate } from "../src/lib/cbr/rate-timeline.ts";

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
  ["2025-09-14", 18],
  ["2025-12-19", 16.5],
  ["2025-12-30", 16],
];

const { keyRates, source } = await fetchCbrRates("2025-06-01", "2026-06-20");
const rates = buildGk395RateTimeline(keyRates, { federalDistrict: "central" });
console.log("source:", source, "change dates:", rates.length);

let failed = 0;
for (const [date, expected] of checks) {
  const got = getRateOnDate(rates, date);
  const ok = got === expected;
  if (!ok) failed++;
  console.log(ok ? "OK" : "FAIL", date, "expected", expected, "got", got);
}

process.exit(failed > 0 ? 1 : 0);
