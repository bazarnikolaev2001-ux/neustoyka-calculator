"use client";

import { formatDateRu, formatMoney } from "@/lib/format";
import type { PaymentAllocation } from "@/lib/payments";

type Props = {
  allocations: PaymentAllocation[];
  unallocated: { paymentId: string; amount: number; documentRef: string }[];
};

export function PaymentAllocationPreview({ allocations, unallocated }: Props) {
  if (allocations.length === 0 && unallocated.length === 0) return null;

  const byPayment = new Map<
    string,
    { ref: string; items: PaymentAllocation[] }
  >();
  for (const a of allocations) {
    const existing = byPayment.get(a.paymentId);
    if (existing) {
      existing.items.push(a);
    } else {
      byPayment.set(a.paymentId, { ref: a.documentRef, items: [a] });
    }
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm">
      <p className="mb-2 font-medium text-slate-800">Автоматическое распределение платежей</p>
      <ul className="space-y-2 text-slate-600">
        {Array.from(byPayment.entries()).map(([id, { ref, items }]) => (
          <li key={id}>
            <span className="font-medium text-slate-700">{ref}</span>
            {items.length === 1 ? (
              <span>
                {" "}
                →{" "}
                {items[0].documentName.trim()
                  ? `${items[0].documentName}: ${formatMoney(items[0].amount)} ₽`
                  : `${formatMoney(items[0].amount)} ₽`}
                {items[0].isPrepayment && (
                  <span className="text-slate-500">
                    {" "}
                    (предоплата {formatDateRu(items[0].date)}, учтена с{" "}
                    {formatDateRu(items[0].effectiveDate)})
                  </span>
                )}
              </span>
            ) : (
              <ul className="ml-4 mt-0.5 list-disc">
                {items.map((item, i) => (
                  <li key={i}>
                    {item.documentName.trim()
                      ? `${item.documentName}: ${formatMoney(item.amount)} ₽`
                      : `${formatMoney(item.amount)} ₽`}
                    {item.isPrepayment && (
                      <span className="text-slate-500">
                        {" "}
                        (предоплата {formatDateRu(item.date)})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {unallocated.length > 0 && (
        <p className="mt-2 text-xs text-amber-800">
          Нераспределённый остаток:{" "}
          {unallocated
            .map((u) => `${u.documentRef} — ${formatMoney(u.amount)} ₽`)
            .join("; ")}
          . Сумма платежей превышает общую задолженность.
        </p>
      )}
    </div>
  );
}
