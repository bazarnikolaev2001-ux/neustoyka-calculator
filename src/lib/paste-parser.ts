import type { DebtDocument, PaymentEntry } from "@/lib/types";
import { generateId } from "@/lib/utils";
import { parseAmount, parseRuDate } from "@/lib/format";

export type ParsedRow = {
  date: string | null;
  amount: number | null;
  document: string;
  linkedDocument?: string;
  raw: string[];
};

export type ParsedPaymentRow = ParsedRow & {
  documentRef: string;
  sourceLine: string;
};

export type ParseResult = {
  rows: ParsedRow[];
  documents: DebtDocument[];
  errors: string[];
};

export type ParsePaymentsResult = {
  rows: ParsedPaymentRow[];
  payments: PaymentEntry[];
  errors: string[];
};

function parseIsoDate(text: string): string | null {
  const trimmed = text.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const [, y, m, d] = match;
  return parseRuDate(`${d}.${m}.${y}`);
}

function parseAnyDate(text: string): string | null {
  return parseRuDate(text) ?? parseIsoDate(text);
}

function parseStrictAmount(text: string): number | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  if (parseAnyDate(trimmed)) return null;
  if (/^\d{1,2}[.,]\d{1,2}$/.test(trimmed)) return null;
  if (!/^-?\d[\d\s\u00a0]*(?:[.,]\d{1,2})?$/.test(trimmed.replace(/\u00a0/g, " "))) {
    return null;
  }
  return parseAmount(trimmed);
}

function parseAmountSafe(text: string): number | null {
  if (parseAnyDate(text)) return null;
  const trimmed = text.trim();
  if (!/[\d]/.test(trimmed)) return null;
  return parseStrictAmount(trimmed);
}

type SplitResult = {
  cols: string[];
  /** Строка из Excel/Sheets с фиксированными колонками (tab или ;) */
  structured: boolean;
};

function splitColumns(line: string): string[] {
  return splitColumnsDetailed(line).cols.filter(Boolean);
}

function splitColumnsDetailed(line: string): SplitResult {
  if (line.includes("\t")) {
    return {
      cols: line.split("\t").map((c) => c.trim()),
      structured: true,
    };
  }
  if (line.includes(";")) {
    return {
      cols: line.split(";").map((c) => c.trim()),
      structured: true,
    };
  }
  if (line.includes("|")) {
    return {
      cols: line.split("|").map((c) => c.trim()),
      structured: true,
    };
  }
  const byDoubleSpace = line.split(/\s{2,}/).map((c) => c.trim()).filter(Boolean);
  if (byDoubleSpace.length > 1) {
    return { cols: byDoubleSpace, structured: false };
  }

  const dateInLine = line.match(/\d{1,2}[./]\d{1,2}[./]\d{2,4}/);
  if (dateInLine) {
    const dateStr = dateInLine[0];
    const rest = line.replace(dateStr, " ").trim();
    const amountMatch = rest.match(/(-?\d[\d\s\u00a0]*(?:[.,]\d{1,2})?)\s*$/);
    if (amountMatch && parseStrictAmount(amountMatch[1]) !== null) {
      const amountStr = amountMatch[1].trim();
      const document = rest.replace(amountMatch[0], "").trim();
      return {
        cols: [dateStr, document, amountStr].filter(Boolean),
        structured: false,
      };
    }
  }

  return { cols: [line.trim()].filter(Boolean), structured: false };
}

function isHeaderRow(line: string, kind: "realization" | "payment"): boolean {
  const lower = line.toLowerCase().trim();

  // Строки данных начинаются с даты — не заголовок
  if (/^\d{1,2}[./]\d{1,2}[./]\d{2,4}/.test(line.trim())) {
    return false;
  }

  if (kind === "payment") {
    return lower.includes("дата") && lower.includes("сумм");
  }

  return (
    (lower.includes("дата") && (lower.includes("сумм") || lower.includes("документ"))) ||
    lower.includes("задолженность") ||
    lower.startsWith("дата\t") ||
    lower.startsWith("date\t")
  );
}

export function parsePastedTable(text: string): ParsedRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  return lines
    .filter((line) => !isHeaderRow(line, "realization"))
    .map((line) => parseLine(line));
}

function parsePastedPaymentsTable(text: string): ParsedPaymentRow[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  return lines
    .filter((line) => !isHeaderRow(line, "payment"))
    .map((line) => parsePaymentLine(line));
}

function parseStructuredColumns(cols: string[]): Pick<ParsedRow, "date" | "amount" | "document"> {
  const date = cols[0] ? parseAnyDate(cols[0]) : null;

  if (cols.length === 2) {
    const second = cols[1]?.trim() ?? "";
    const asAmount = parseStrictAmount(second);
    if (asAmount !== null) {
      return { date, amount: asAmount, document: "" };
    }
    return { date, amount: null, document: second };
  }

  if (cols.length >= 3) {
    // Порядок колонок: дата | документ | сумма (сумма — всегда последняя)
    const amount = parseStrictAmount(cols[cols.length - 1]);
    const document = cols.slice(1, -1).join(" ").trim();
    return { date, amount, document };
  }

  return { date, amount: null, document: "" };
}

function parseLine(line: string): ParsedRow {
  const { cols, structured } = splitColumnsDetailed(line);
  let date: string | null = null;
  let amount: number | null = null;
  const docParts: string[] = [];

  if (structured && cols.length >= 2) {
    const parsed = parseStructuredColumns(cols);
    return { ...parsed, raw: cols };
  }

  for (const col of cols) {
    const d = parseAnyDate(col);
    if (d) {
      if (!date) date = d;
      else docParts.push(col);
      continue;
    }

    const a = parseAmountSafe(col);
    if (a !== null && amount === null) {
      amount = a;
      continue;
    }

    if (col) docParts.push(col);
  }

  if (!date) {
    const m = line.match(/\d{1,2}[./]\d{1,2}[./]\d{2,4}/);
    if (m) date = parseRuDate(m[0]);
  }
  if (amount === null && !structured) {
    const withoutDate = date
      ? line.replace(formatDateForSearch(date), "")
      : line;
    const amountAtEnd = withoutDate.match(
      /(-?\d[\d\s\u00a0]*(?:[.,]\d{1,2})?)\s*$/
    );
    if (amountAtEnd) {
      amount = parseStrictAmount(amountAtEnd[1]);
    }
  }

  let document = docParts.join(" ").trim();

  return { date, amount, document, raw: cols };
}

function parsePaymentLine(line: string): ParsedPaymentRow {
  const { cols, structured } = splitColumnsDetailed(line);

  if (structured && cols.length >= 2) {
    const parsed = parseStructuredColumns(cols);
    return {
      date: parsed.date,
      amount: parsed.amount,
      document: parsed.document,
      documentRef: parsed.document,
      sourceLine: line,
      raw: cols,
    };
  }

  let date: string | null = cols[0] ? parseAnyDate(cols[0]) : null;
  let amount: number | null = null;
  let documentRef = "";

  if (cols.length >= 3) {
    documentRef = cols.slice(1, -1).join(" ").trim() || cols[1]?.trim() || "";
    amount = cols[cols.length - 1] ? parseStrictAmount(cols[cols.length - 1]) : null;
  } else if (cols.length === 2) {
    const asAmount = cols[1] ? parseStrictAmount(cols[1]) : null;
    if (asAmount !== null) {
      amount = asAmount;
    } else {
      documentRef = cols[1]?.trim() || "";
    }
  }

  if (amount === null && date) {
    const afterDate = line.replace(/^\s*\d{1,2}[./]\d{1,2}[./]\d{2,4}\s*/, "");
    const amountAtEnd = afterDate.match(/(-?\d[\d\s\u00a0]*(?:[.,]\d{1,2})?)\s*$/);
    if (amountAtEnd) {
      amount = parseStrictAmount(amountAtEnd[1]);
      if (!documentRef) {
        documentRef = afterDate.replace(amountAtEnd[0], "").trim();
      }
    }
  }

  if (!documentRef) {
    const base = parseLine(line);
    documentRef = base.document;
    if (!date) date = base.date;
    if (amount === null && base.amount !== null) {
      amount = base.amount;
    }
  }

  if (!date) {
    const m = line.match(/^\s*(\d{1,2}[./]\d{1,2}[./]\d{2,4})/);
    if (m) date = parseRuDate(m[1]);
  }

  return {
    date,
    amount,
    document: documentRef,
    documentRef,
    sourceLine: line,
    raw: cols,
  };
}

function formatDateForSearch(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/** Только реализации — без оплат в одной таблице */
export function rowsToRealizations(rows: ParsedRow[]): DebtDocument[] {
  return rows
    .filter((row) => row.date && row.amount !== null)
    .map((row) => ({
      id: generateId(),
      debtDate: row.date!,
      documentName: row.document.trim(),
      amount: Math.abs(row.amount!),
      payments: [],
    }));
}

export function rowsToPayments(rows: ParsedPaymentRow[]): PaymentEntry[] {
  return rows
    .filter((row) => row.date && row.amount !== null)
    .map((row) => ({
      id: generateId(),
      date: row.date!,
      amount: Math.abs(row.amount!),
      documentRef: row.documentRef.trim(),
    }));
}

export function smartParseRealizations(text: string): ParseResult {
  const rows = parsePastedTable(text);
  const documents = rowsToRealizations(rows);
  const errors: string[] = [];

  const validRows = rows.filter((r) => r.date && r.amount !== null);
  const invalidCount = rows.length - validRows.length;

  if (rows.length === 0) {
    errors.push("Не найдено строк. Вставьте таблицу из Excel или Google Sheets.");
  } else if (validRows.length === 0) {
    errors.push(
      "Не удалось распознать данные. В каждой строке нужны дата и сумма."
    );
  } else if (invalidCount > 0) {
    errors.push(`Пропущено строк: ${invalidCount} (не хватает даты или суммы).`);
  }

  if (validRows.length > 0 && documents.length === 0) {
    errors.push("Не удалось создать реализации из вставленных данных.");
  }

  return { rows, documents, errors };
}

export function smartParsePayments(text: string): ParsePaymentsResult {
  const rows = parsePastedPaymentsTable(text);
  const errors: string[] = [];

  const validRows = rows.filter((r) => r.date && r.amount !== null);
  const payments = rowsToPayments(rows);

  if (rows.length === 0) {
    errors.push("Не найдено строк. Вставьте таблицу с платежами.");
  } else if (validRows.length === 0) {
    errors.push(
      "В каждой строке нужны: дата и сумма; платежное поручение — по желанию."
    );
  } else if (rows.length - validRows.length > 0) {
    errors.push(
      `Пропущено строк: ${rows.length - validRows.length} (не хватает даты или суммы).`
    );
  }

  if (validRows.length > 0 && payments.length === 0) {
    errors.push("Не удалось создать платежи.");
  }

  return { rows, payments, errors };
}

/** @deprecated */
export function smartParse(text: string): ParseResult {
  return smartParseRealizations(text);
}

/** @deprecated */
export function smartParseToDocuments(text: string): DebtDocument[] {
  return smartParseRealizations(text).documents;
}

/** @deprecated */
export function rowsToDocuments(rows: ParsedRow[]): DebtDocument[] {
  return rowsToRealizations(rows);
}
