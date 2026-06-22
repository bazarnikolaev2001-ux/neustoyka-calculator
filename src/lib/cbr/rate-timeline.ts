import { addDays, format, parseISO } from "date-fns";
import type { CbrRateEntry } from "@/lib/types";

export type RateSegment = {
  from: string;
  to: string;
  rate: number;
};

/** Build step-function timeline: each segment has constant CB key rate */
export function buildRateSegments(
  rates: CbrRateEntry[],
  periodFrom: string,
  periodTo: string
): RateSegment[] {
  if (rates.length === 0) return [];

  const sorted = [...rates].sort((a, b) => a.date.localeCompare(b.date));

  let applicableRate = sorted[0].rate;
  for (const r of sorted) {
    if (r.date <= periodFrom) applicableRate = r.rate;
    else break;
  }

  const changeDates: { date: string; rate: number }[] = [];
  for (const r of sorted) {
    if (r.date > periodFrom && r.date <= periodTo) {
      changeDates.push({ date: r.date, rate: r.rate });
    }
  }

  const segments: RateSegment[] = [];
  let segStart = periodFrom;
  let currentRate = applicableRate;

  for (const change of changeDates) {
    const segEnd = format(addDays(parseISO(change.date), -1), "yyyy-MM-dd");
    if (segStart <= segEnd) {
      segments.push({ from: segStart, to: segEnd, rate: currentRate });
    }
    segStart = change.date;
    currentRate = change.rate;
  }

  if (segStart <= periodTo) {
    segments.push({ from: segStart, to: periodTo, rate: currentRate });
  }

  return segments;
}

export function getRateOnDate(rates: CbrRateEntry[], date: string): number {
  const sorted = [...rates].sort((a, b) => a.date.localeCompare(b.date));
  let rate = sorted[0]?.rate ?? 0;
  for (const r of sorted) {
    if (r.date <= date) rate = r.rate;
    else break;
  }
  return rate;
}
