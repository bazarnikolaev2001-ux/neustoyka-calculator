"use client";

import { Trash2 } from "lucide-react";
import type { DebtDocument } from "@/lib/types";

type Props = {
  document: DebtDocument;
  index: number;
  showContractPercent: boolean;
  onChange: (doc: DebtDocument) => void;
  onRemove: () => void;
  canRemove: boolean;
};

export function DocumentCard({
  document,
  index,
  showContractPercent,
  onChange,
  onRemove,
  canRemove,
}: Props) {
  const update = (patch: Partial<DebtDocument>) => {
    onChange({ ...document, ...patch, payments: [] });
  };

  return (
    <div className="section-card space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="text-xs font-medium uppercase tracking-wide text-brand-600">
            Реализация {index + 1}
          </span>
          <h3 className="mt-1 text-lg font-semibold text-slate-900">
            {document.documentName || "Новая реализация"}
          </h3>
        </div>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
            title="Удалить реализацию"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1.5">
          <span className="text-sm font-medium text-slate-700">Дата возникновения</span>
          <input
            type="date"
            className="input-field"
            value={document.debtDate}
            onChange={(e) => update({ debtDate: e.target.value })}
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-medium text-slate-700">Документ</span>
          <input
            type="text"
            className="input-field"
            placeholder="УПД №ЦБ-10049 от 27.06.2025"
            value={document.documentName}
            onChange={(e) => update({ documentName: e.target.value })}
          />
        </label>

        <label className="space-y-1.5">
          <span className="text-sm font-medium text-slate-700">Сумма задолженности, ₽</span>
          <input
            type="number"
            min={0}
            step={0.01}
            className="input-field"
            value={document.amount || ""}
            onChange={(e) => update({ amount: parseFloat(e.target.value) || 0 })}
          />
        </label>

        {showContractPercent && (
          <label className="space-y-1.5">
            <span className="text-sm font-medium text-slate-700">% в день (договор)</span>
            <input
              type="number"
              min={0}
              step={0.01}
              className="input-field"
              placeholder="0,20"
              value={document.contractDailyPercent ?? ""}
              onChange={(e) =>
                update({
                  contractDailyPercent: parseFloat(e.target.value) || undefined,
                })
              }
            />
          </label>
        )}
      </div>
    </div>
  );
}
