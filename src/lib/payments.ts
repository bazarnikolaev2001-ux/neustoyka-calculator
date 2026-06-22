import { compareAsc, parseISO } from "date-fns";
import type { DebtDocument, Payment, PaymentEntry } from "@/lib/types";
import { roundMoney } from "@/lib/format";

export type PaymentAllocation = {
  paymentId: string;
  documentId: string;
  documentName: string;
  /** Фактическая дата платежа */
  date: string;
  /** Дата учёта в расчёте (не раньше даты реализации) */
  effectiveDate: string;
  isPrepayment: boolean;
  amount: number;
  documentRef: string;
};

function effectivePaymentDate(paymentDate: string, debtDate: string): string {
  return compareAsc(parseISO(paymentDate), parseISO(debtDate)) < 0
    ? debtDate
    : paymentDate;
}

export type AllocationResult = {
  documents: DebtDocument[];
  allocations: PaymentAllocation[];
  unallocated: { paymentId: string; amount: number; documentRef: string }[];
};

/**
 * Автоматически распределяет платежи по реализациям (FIFO):
 * — реализации по дате возникновения;
 * — платежи по дате;
 * — один платёж может закрыть одну или несколько реализаций;
 * — предоплата (до даты поставки) засчитывается в ближайшую реализацию.
 */
export function allocatePayments(
  documents: DebtDocument[],
  payments: PaymentEntry[]
): AllocationResult {
  const sortedDocs = [...documents].sort((a, b) =>
    compareAsc(parseISO(a.debtDate), parseISO(b.debtDate))
  );

  const remaining = new Map<string, number>();
  for (const doc of sortedDocs) {
    remaining.set(doc.id, roundMoney(doc.amount));
  }

  const allocatedByDoc = new Map<string, Payment[]>();
  for (const doc of documents) {
    allocatedByDoc.set(doc.id, []);
  }

  const allocations: PaymentAllocation[] = [];
  const unallocated: AllocationResult["unallocated"] = [];

  const sortedPayments = [...payments].sort((a, b) => {
    const cmp = compareAsc(parseISO(a.date), parseISO(b.date));
    return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
  });

  for (const payment of sortedPayments) {
    let left = roundMoney(payment.amount);
    if (left <= 0) continue;

    for (const doc of sortedDocs) {
      if (left <= 0) break;

      const rem = remaining.get(doc.id) ?? 0;
      if (rem <= 0) continue;

      const applied = roundMoney(Math.min(left, rem));
      if (applied <= 0) continue;

      const isPrepayment =
        compareAsc(parseISO(payment.date), parseISO(doc.debtDate)) < 0;
      const effectiveDate = effectivePaymentDate(payment.date, doc.debtDate);

      allocatedByDoc.get(doc.id)!.push({
        id: `${payment.id}__${doc.id}`,
        date: effectiveDate,
        amount: applied,
        documentRef: payment.documentRef,
        isPrepayment,
      });

      allocations.push({
        paymentId: payment.id,
        documentId: doc.id,
        documentName: doc.documentName,
        date: payment.date,
        effectiveDate,
        isPrepayment,
        amount: applied,
        documentRef: payment.documentRef,
      });

      remaining.set(doc.id, roundMoney(rem - applied));
      left = roundMoney(left - applied);
    }

    if (left > 0) {
      unallocated.push({
        paymentId: payment.id,
        amount: left,
        documentRef: payment.documentRef,
      });
    }
  }

  const resultDocuments = documents.map((doc) => ({
    ...doc,
    payments: allocatedByDoc
      .get(doc.id)!
      .sort((a, b) => a.date.localeCompare(b.date)),
  }));

  return {
    documents: resultDocuments,
    allocations,
    unallocated,
  };
}

export function computeBalanceSummary(
  documents: DebtDocument[],
  payments: PaymentEntry[]
): { remainingDebt: number; overpayment: number } {
  const totalDebt = roundMoney(documents.reduce((s, d) => s + d.amount, 0));
  const totalPaid = roundMoney(payments.reduce((s, p) => s + p.amount, 0));
  const diff = roundMoney(totalDebt - totalPaid);

  return {
    remainingDebt: diff > 0 ? diff : 0,
    overpayment: diff < 0 ? roundMoney(-diff) : 0,
  };
}

/** @deprecated используйте allocatePayments */
export function documentsWithPayments(
  documents: DebtDocument[],
  payments: PaymentEntry[]
): DebtDocument[] {
  return allocatePayments(documents, payments).documents;
}
