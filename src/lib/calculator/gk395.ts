import {
  countDaysBank360,
  countDaysInclusive,
  formatMoney,
  formatRate,
  roundMoney,
  splitPeriodByCalendarYear,
} from "@/lib/format";
import { resolveDocumentRates } from "@/lib/cbr/gk395-timeline";
import { buildRateSegments } from "@/lib/cbr/rate-timeline";
import type {
  CalculationSettings,
  CbrRateEntry,
  Gk395DayCountMode,
  PeriodRow,
} from "@/lib/types";

const BANK360_DIVISOR = 360;

export type Gk395CalcOptions = Pick<
  CalculationSettings,
  "useFixedRefinancingRate" | "gk395DayCountMode"
> & {
  debtDate: string;
};

function calcGk395PeriodCalendar(
  debt: number,
  from: string,
  to: string,
  rate: number,
  daysInYear: number
): PeriodRow {
  const days = countDaysInclusive(from, to);
  const penalty = roundMoney((debt * days * (rate / 100)) / daysInYear);
  const formula = `${formatMoney(debt)} × ${days} × ${formatRate(rate)} / ${daysInYear}`;

  return { kind: "period", debt, from, to, days, rate, formula, penalty };
}

function calcGk395PeriodBank360(
  debt: number,
  from: string,
  to: string,
  rate: number
): PeriodRow {
  const days = countDaysBank360(from, to);
  const penalty = roundMoney((debt * days * (rate / 100)) / BANK360_DIVISOR);
  const formula = `${formatMoney(debt)} × ${days} × ${formatRate(rate)} / ${BANK360_DIVISOR}`;

  return { kind: "period", debt, from, to, days, rate, formula, penalty };
}

function calcGk395Period(
  debt: number,
  from: string,
  to: string,
  rate: number,
  daysInYear: number,
  dayCountMode: Gk395DayCountMode
): PeriodRow {
  if (dayCountMode === "bank360") {
    return calcGk395PeriodBank360(debt, from, to, rate);
  }
  return calcGk395PeriodCalendar(debt, from, to, rate, daysInYear);
}

export function calcGk395WithRates(
  debt: number,
  from: string,
  to: string,
  rates: CbrRateEntry[],
  options: Gk395CalcOptions
): PeriodRow[] {
  const dayCountMode = options.gk395DayCountMode ?? "calendar";
  const effectiveRates = resolveDocumentRates(
    rates,
    options.debtDate,
    options.useFixedRefinancingRate ?? false
  );
  const rateSegments = buildRateSegments(effectiveRates, from, to);
  const rows: PeriodRow[] = [];

  for (const seg of rateSegments) {
    if (dayCountMode === "bank360") {
      rows.push(
        calcGk395PeriodBank360(debt, seg.from, seg.to, seg.rate)
      );
      continue;
    }

    const yearParts = splitPeriodByCalendarYear(seg.from, seg.to);
    for (const part of yearParts) {
      rows.push(
        calcGk395Period(
          debt,
          part.from,
          part.to,
          seg.rate,
          part.daysInYear,
          dayCountMode
        )
      );
    }
  }

  return rows;
}

export function calcContractPeriod(
  debt: number,
  from: string,
  to: string,
  dailyPercent: number
): PeriodRow {
  const days = countDaysInclusive(from, to);
  const penalty = roundMoney(debt * days * (dailyPercent / 100));
  const formula = `${formatMoney(debt)} × ${days} × ${formatRate(dailyPercent)}`;

  return {
    kind: "period",
    debt,
    from,
    to,
    days,
    rate: dailyPercent,
    formula,
    penalty,
  };
}
