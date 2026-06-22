import type { CbrRateEntry, FederalDistrict } from "@/lib/types";
import { getDepositRateEntries } from "./deposit-rates-by-district";
import {
  GK395_DEPOSIT_RATE_START,
  GK395_KEY_RATE_ARTICLE_START,
  REFINANCING_CBR_RATES,
} from "./refinancing-rates";
import { getRateOnDate } from "./rate-timeline";

export type Gk395TimelineOptions = {
  federalDistrict?: FederalDistrict;
};

function mergeRateEntries(entries: CbrRateEntry[]): CbrRateEntry[] {
  const byDate = new Map<string, number>();
  for (const r of entries) {
    byDate.set(r.date, r.rate);
  }
  return Array.from(byDate.entries())
    .map(([date, rate]) => ({ date, rate }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Полная шкала ст. 395 ГК РФ:
 * рефинансирование → средние ставки по вкладам (ФО) → ключевая ставка с 01.08.2016.
 */
export function buildGk395RateTimeline(
  keyRates: CbrRateEntry[],
  options: Gk395TimelineOptions = {}
): CbrRateEntry[] {
  const district = options.federalDistrict ?? "central";

  const refinancingPart = REFINANCING_CBR_RATES.filter(
    (r) => r.date < GK395_DEPOSIT_RATE_START
  );
  const depositPart = getDepositRateEntries(district);

  const rateOnAug2016 = getRateOnDate(keyRates, GK395_KEY_RATE_ARTICLE_START);
  const keyTransition: CbrRateEntry = {
    date: GK395_KEY_RATE_ARTICLE_START,
    rate: rateOnAug2016,
  };
  const keyChangesAfter = keyRates.filter(
    (r) => r.date > GK395_KEY_RATE_ARTICLE_START
  );

  return mergeRateEntries([
    ...refinancingPart,
    ...depositPart,
    keyTransition,
    ...keyChangesAfter,
  ]);
}

/** Фиксированная ставка рефинансирования на дату долга (до 01.06.2015) */
export function resolveDocumentRates(
  timeline: CbrRateEntry[],
  debtDate: string,
  useFixedRefinancingRate: boolean
): CbrRateEntry[] {
  if (!useFixedRefinancingRate || debtDate >= GK395_DEPOSIT_RATE_START) {
    return timeline;
  }

  const fixedRate = getRateOnDate(REFINANCING_CBR_RATES, debtDate);
  const modern = timeline.filter((r) => r.date >= GK395_DEPOSIT_RATE_START);

  return mergeRateEntries([
    { date: debtDate, rate: fixedRate },
    ...modern,
  ]);
}
