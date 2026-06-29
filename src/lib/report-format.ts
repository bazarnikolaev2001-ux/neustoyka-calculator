import { formatDateRu } from "@/lib/format";
import type { DebtDocument } from "@/lib/types";

/** Заголовок блока: Расчёт задолженности, возникшей 27.06.2025 (УПД №… от 27.06.2025) */
export function buildDocumentTitle(doc: DebtDocument): string {
  const dateRu = formatDateRu(doc.debtDate);
  const name = doc.documentName.trim();
  if (!name) {
    return `Расчёт задолженности, возникшей ${dateRu}`;
  }
  const hasDateSuffix = /\sот\s+\d/.test(name);
  const docLabel = hasDateSuffix ? name : `${name} от ${dateRu}`;
  return `Расчёт задолженности, возникшей ${dateRu} (${docLabel})`;
}

export function buildReportTitle(calculationDate: string): string {
  return `Расчёт неустойки на ${formatDateRu(calculationDate)}`;
}

export function formatTotalLine(amount: number): string {
  return `Итого: ${new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)} руб.`;
}

export function formatGrandTotalLine(amount: number): string {
  return `Общий итого: ${formatSummaryAmount(amount)} руб.`;
}

function formatSummaryAmount(amount: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatRemainingDebtLine(amount: number): string {
  return `Сумма основного долга: ${formatSummaryAmount(amount)} руб.`;
}

export function formatOverpaymentLine(amount: number): string {
  return `Переплата: ${formatSummaryAmount(amount)} руб.`;
}

export function formatTotalInterestLine(amount: number): string {
  return `Сумма процентов по всем задолженностям: ${formatSummaryAmount(amount)} руб.`;
}
