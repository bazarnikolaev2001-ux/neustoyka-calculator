import { addDays, compareAsc, format, parseISO } from "date-fns";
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

function periodStartAfter(prevEvent: TimelineEvent, debtDate: string): string {
  if (prevEvent.type === "start") return prevEvent.date;
  if (prevEvent.type === "payment" && prevEvent.date === debtDate) {
    // Предоплата: день поставки считается на остаток
    if (prevEvent.payment.isPrepayment) return debtDate;
    // Фактическая оплата в день поставки: день уже учтён на полную сумму
    return dayAfter(debtDate);
  }
  return dayAfter(prevEvent.date);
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
  let deliveryDayPenaltyCharged = false;

  for (let i = 0; i < timeline.length; i++) {
    const event = timeline[i];

    if (event.type === "start") {
      currentDebt = event.amount;
      continue;
    }

    if (event.type === "payment") {
      // Оплаты в день поставки
      if (event.date === debtDate) {
        if (!event.payment.isPrepayment && !deliveryDayPenaltyCharged && currentDebt > 0) {
          rows.push(
            ...buildPeriodRows(
              currentDebt,
              debtDate,
              debtDate,
              settings,
              cbrRates,
              doc
            )
          );
          deliveryDayPenaltyCharged = true;
        }

        rows.push({
          kind: "payment",
          debt: -event.payment.amount,
          date: event.payment.date,
          label: `Оплата задолженности (${event.payment.documentRef})`,
        });
        currentDebt = Math.max(0, currentDebt - event.payment.amount);
        continue;
      }

      const prevEvent = timeline[i - 1];
      const periodStart = periodStartAfter(prevEvent, debtDate);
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
    const periodStart = periodStartAfter(lastEvent, debtDate);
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
