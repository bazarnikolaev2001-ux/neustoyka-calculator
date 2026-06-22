"use client";

import { Plus, Trash2, Wallet } from "lucide-react";
import type { PaymentEntry } from "@/lib/types";
import { generateId } from "@/lib/utils";
import { todayIso } from "@/lib/format";

type Props = {
  payments: PaymentEntry[];
  onChange: (payments: PaymentEntry[]) => void;
};

export function PaymentsSection({ payments, onChange }: Props) {
  const addPayment = () => {
    const payment: PaymentEntry = {
      id: generateId(),
      date: todayIso(),
      amount: 0,
      documentRef: `Платежное поручение № ${payments.length + 1}`,
    };
    onChange([...payments, payment]);
  };

  const updatePayment = (id: string, patch: Partial<PaymentEntry>) => {
    onChange(payments.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const removePayment = (id: string) => {
    onChange(payments.filter((p) => p.id !== id));
  };

  return (
    <div className="section-card space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-brand-600" />
          <h3 className="text-lg font-semibold">Платежи</h3>
        </div>
        <button type="button" onClick={addPayment} className="btn-secondary py-1.5 text-xs">
          <Plus className="h-3.5 w-3.5" />
          Добавить платёж
        </button>
      </div>

      <p className="text-sm text-slate-600">
        Платежи автоматически распределяются по реализациям (от старых к новым).
        Предоплата до даты поставки засчитывается в ближайшую реализацию.
      </p>

      {payments.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">
          Нет платежей — расчёт будет произведён до выбранной даты без учёта оплат
        </p>
      ) : (
        <div className="space-y-2">
          {payments.map((payment, index) => (
            <div
              key={payment.id}
              className="grid gap-2 rounded-lg border border-slate-100 bg-slate-50/50 p-3 sm:grid-cols-[140px_120px_1fr_36px]"
            >
              <input
                type="date"
                className="input-field"
                value={payment.date}
                onChange={(e) => updatePayment(payment.id, { date: e.target.value })}
              />
              <input
                type="number"
                min={0}
                step={0.01}
                className="input-field"
                placeholder="Сумма"
                value={payment.amount || ""}
                onChange={(e) =>
                  updatePayment(payment.id, {
                    amount: parseFloat(e.target.value) || 0,
                  })
                }
              />
              <input
                type="text"
                className="input-field"
                placeholder="Платежное поручение № 1"
                value={payment.documentRef}
                onChange={(e) =>
                  updatePayment(payment.id, { documentRef: e.target.value })
                }
              />
              <button
                type="button"
                onClick={() => removePayment(payment.id)}
                className="flex items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                title={`Удалить платёж ${index + 1}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
