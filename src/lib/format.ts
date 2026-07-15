import {
  addDays,
  compareAsc,
  differenceInCalendarDays,
  format,
  isWeekend,
  parseISO,
} from "date-fns";
import { ru } from "date-fns/locale";

export function formatDateRu(isoDate: string): string {
  return format(parseISO(isoDate), "dd.MM.yyyy", { locale: ru });
}

export function formatMoney(value: number): string {
  const abs = Math.abs(value);
  const formatted = new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return value < 0 ? `-${formatted}` : formatted;
}

export function formatPenalty(value: number): string {
  return `${formatMoney(value)} р.`;
}

export function formatRate(rate: number): string {
  const formatted = new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: rate % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rate);
  return `${formatted}%`;
}

export function countDaysInclusive(from: string, to: string): number {
  const diff = differenceInCalendarDays(parseISO(to), parseISO(from));
  return diff + 1;
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** Банковский способ: 30 дней в месяце, делитель 360 (как dogovor-urist loanType=2) */
export function countDaysBank360(from: string, to: string): number {
  const d1 = parseISO(from);
  const d2 = parseISO(to);
  let day1 = d1.getDate();
  let day2 = d2.getDate();
  const month1 = d1.getMonth() + 1;
  const month2 = d2.getMonth() + 1;
  const year1 = d1.getFullYear();
  const year2 = d2.getFullYear();

  if (day1 === daysInMonth(year1, month1)) {
    day1 = 30;
  }
  if (day2 === 31) {
    day2 = 30;
  }

  return 30 * (12 * (year2 - year1) + (month2 - month1)) + day2 - day1 + 1;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInCalendarYear(year: number): 365 | 366 {
  return isLeapYear(year) ? 366 : 365;
}

export type CalendarYearSegment = {
  from: string;
  to: string;
  daysInYear: 365 | 366;
};

/** Делит период по границам календарных лет для расчёта по ст. 395 */
export function splitPeriodByCalendarYear(
  from: string,
  to: string
): CalendarYearSegment[] {
  if (from > to) return [];

  const segments: CalendarYearSegment[] = [];
  let cursor = from;

  while (compareAsc(parseISO(cursor), parseISO(to)) <= 0) {
    const year = parseISO(cursor).getFullYear();
    const yearEnd = `${year}-12-31`;
    const segEnd = yearEnd < to ? yearEnd : to;

    segments.push({
      from: cursor,
      to: segEnd,
      daysInYear: daysInCalendarYear(year),
    });

    if (segEnd >= to) break;
    cursor = format(addDays(parseISO(segEnd), 1), "yyyy-MM-dd");
  }

  return segments;
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function toIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function todayIso(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function parseRuDate(text: string): string | null {
  const trimmed = text.trim();
  const match = trimmed.match(/^(\d{1,2})[./](\d{1,2})[./](\d{2,4})$/);
  if (!match) return null;
  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  let year = parseInt(match[3], 10);
  if (year < 100) year += 2000;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const iso = `${year.toString().padStart(4, "0")}-${month.toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
  const d = parseISO(iso);
  if (isNaN(d.getTime())) return null;
  return iso;
}

export function parseAmount(text: string): number | null {
  const cleaned = text
    .replace(/\s/g, "")
    .replace(/₽|руб\.?|р\.?/gi, "")
    .replace(",", ".");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

/** Первый день начисления неустойки с учётом отсрочки */
export function getFirstPenaltyDate(
  debtDate: string,
  deferralDays: number,
  mode: "calendar" | "working" = "calendar"
): string {
  const days = Math.max(0, Math.floor(deferralDays));

  if (mode === "calendar") {
    return format(addDays(parseISO(debtDate), 1 + days), "yyyy-MM-dd");
  }

  let cursor = parseISO(debtDate);
  let counted = 0;
  while (counted < days) {
    cursor = addDays(cursor, 1);
    if (!isWeekend(cursor)) counted++;
  }
  return format(addDays(cursor, 1), "yyyy-MM-dd");
}
