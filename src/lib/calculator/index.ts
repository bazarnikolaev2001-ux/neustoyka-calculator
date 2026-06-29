import { addDays, compareAsc, format, parseISO } from "date-fns";
import { getFirstPenaltyDate as resolveFirstPenaltyDate } from "@/lib/format";
import { buildDocumentTitle } from "@/lib/report-format";
import type {
  CalculationRow,
  CalculationSettings,
  CbrRateEntry,
  DebtDocument,
  DocumentResult,
  Payment,
} from "@/lib/types";
import { calcContractPeriod, calcGk395WithRates } from "./gk395";

type TimelineEvent =
  | { type: "start"; date: string; amount: number }
  | { type: "payment"; date: string; payment: Payment };

function buildTimeline(doc: DebtDocument): TimelineEvent[] {
  const events: TimelineEvent[] = [
    { type: "start", date: doc.debtDate, amount: doc.amount },
  ];
  for (const p of doc.payments) {
    events.push({ type: "payment", date: p.date, payment: p });
  }
  events.sort((a, b) => {
    const cmp = compareAsc(parseISO(a.date), parseISO(b.date));
    if (cmp !== 0) return cmp;
    if (a.type === "start") return -1;
    if (b.type === "start") return 1;
    return 0;
  });
  return events;
}

function dayAfter(isoDate: string): string {
  return format(addDays(parseISO(isoDate), 1), "yyyy-MM-dd");
}

function maxDate(a: string, b: string): string {
  return compareAsc(parseISO(a), parseISO(b)) >= 0 ? a : b;
}

/** Первый день начисления неустойки: день после реализации + отсрочка */
export function getFirstPenaltyDate(
  debtDate: string,
  settings: CalculationSettings
): string {
  const deferral =
    settings.useDeferral && settings.deferralDays
      ? Math.max(0, Math.floor(settings.deferralDays))
      : 0;
  const mode = settings.deferralDayCountMode ?? "calendar";
  return resolveFirstPenaltyDate(debtDate, deferral, mode);
}

function periodStartAfter(
  prevEvent: TimelineEvent,
  debtDate: string,
  settings: CalculationSettings
): string {
  const firstPenalty = getFirstPenaltyDate(debtDate, settings);

  if (prevEvent.type === "start") {
    return firstPenalty;
  }

  return maxDate(dayAfter(prevEvent.date), firstPenalty);
}

function getContractPercent(
  doc: DebtDocument,
  settings: CalculationSettings
): number {
  return doc.contractDailyPercent ?? settings.contractDailyPercent ?? 0;
}

export function calculateDocument(
  doc: DebtDocument,
  settings: CalculationSettings,
  cbrRates: CbrRateEntry[]
): DocumentResult {
  const rows: CalculationRow[] = [];
  const timeline = buildTimeline(doc);
  const calcDate = settings.calculationDate;
  const debtDate = doc.debtDate;

  let currentDebt = 0;

  for (let i = 0; i < timeline.length; i++) {
    const event = timeline[i];

    if (event.type === "start") {
      currentDebt = event.amount;
      continue;
    }

    if (event.type === "payment") {
      const prevEvent = timeline[i - 1];
      const periodStart = periodStartAfter(prevEvent, debtDate, settings);
      const periodEnd = event.date;
      const isSameDayAsPrevPayment =
        prevEvent.type === "payment" && prevEvent.date === event.date;

      if (
        currentDebt > 0 &&
        !isSameDayAsPrevPayment &&
        periodStart <= periodEnd
      ) {
        const periodRows = buildPeriodRows(
          currentDebt,
          periodStart,
          periodEnd,
          settings,
          cbrRates,
          doc
        );
        rows.push(...periodRows);
      }

      rows.push({
        kind: "payment",
        debt: -event.payment.amount,
        date: event.payment.date,
        label: `Оплата задолженности (${event.payment.documentRef})`,
      });

      currentDebt = Math.max(0, currentDebt - event.payment.amount);
    }
  }

  const lastEvent = timeline[timeline.length - 1];
  if (currentDebt > 0) {
    const periodStart = periodStartAfter(lastEvent, debtDate, settings);
    if (periodStart <= calcDate) {
      const periodRows = buildPeriodRows(
        currentDebt,
        periodStart,
        calcDate,
        settings,
        cbrRates,
        doc
      );
      rows.push(...periodRows);
    }
  }

  const totalPenalty = rows
    .filter((r): r is Extract<CalculationRow, { kind: "period" }> => r.kind === "period")
    .reduce((sum, r) => sum + r.penalty, 0);

  const title = buildDocumentTitle(doc);

  return { document: doc, rows, totalPenalty: roundTotal(totalPenalty), title };
}

function buildPeriodRows(
  debt: number,
  from: string,
  to: string,
  settings: CalculationSettings,
  cbrRates: CbrRateEntry[],
  doc: DebtDocument
) {
  if (from > to) return [];

  if (settings.mode === "gk395") {
    return calcGk395WithRates(debt, from, to, cbrRates, {
      debtDate: doc.debtDate,
      useFixedRefinancingRate: settings.useFixedRefinancingRate,
      gk395DayCountMode: settings.gk395DayCountMode,
    });
  }
  const pct = getContractPercent(doc, settings);
  return [calcContractPeriod(debt, from, to, pct)];
}

function roundTotal(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateAll(
  documents: DebtDocument[],
  settings: CalculationSettings,
  cbrRates: CbrRateEntry[]
): DocumentResult[] {
  return documents.map((doc) => calculateDocument(doc, settings, cbrRates));
}
