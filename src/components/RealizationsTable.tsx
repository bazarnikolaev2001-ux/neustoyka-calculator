"use client";

import { FileText, Plus, Trash2 } from "lucide-react";
import { DateInput } from "@/components/DateInput";
import type { DebtDocument } from "@/lib/types";

type Props = {
  documents: DebtDocument[];
  showContractPercent: boolean;
  onChange: (index: number, doc: DebtDocument) => void;
  onRemove: (index: number) => void;
  onAdd: () => void;
};

export function RealizationsTable({
  documents,
  showContractPercent,
  onChange,
  onRemove,
  onAdd,
}: Props) {
  const update = (index: number, patch: Partial<DebtDocument>) => {
    const doc = documents[index];
    onChange(index, { ...doc, ...patch, payments: [] });
  };

  return (
    <div className="section-card overflow-hidden !p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3 w-12">№</th>
              <th className="px-4 py-3">Документ</th>
              <th className="px-4 py-3 w-44">Дата возникновения</th>
              <th className="px-4 py-3 w-44">Сумма задолженности, ₽</th>
              {showContractPercent && (
                <th className="px-4 py-3 w-36">% в день</th>
              )}
              <th className="px-4 py-3 w-24 text-center">Действия</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc, index) => (
              <tr
                key={doc.id}
                className="border-b border-slate-100 last:border-0 hover:bg-slate-50/50"
              >
                <td className="px-4 py-3 tabular-nums text-slate-500">{index + 1}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-brand-400" />
                    <input
                      type="text"
                      className="input-field input-field-table"
                      placeholder="УПД №1"
                      value={doc.documentName}
                      onChange={(e) =>
                        update(index, { documentName: e.target.value })
                      }
                    />
                  </div>
                </td>
                <td className="px-4 py-3">
                  <DateInput
                    className="input-field input-field-table"
                    value={doc.debtDate}
                    onChange={(iso) => update(index, { debtDate: iso })}
                  />
                </td>
                <td className="px-4 py-3">
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    className="input-field input-field-table text-right tabular-nums"
                    value={doc.amount || ""}
                    onChange={(e) =>
                      update(index, { amount: parseFloat(e.target.value) || 0 })
                    }
                  />
                </td>
                {showContractPercent && (
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      className="input-field input-field-table text-right tabular-nums"
                      placeholder="0,20"
                      value={doc.contractDailyPercent ?? ""}
                      onChange={(e) =>
                        update(index, {
                          contractDailyPercent:
                            parseFloat(e.target.value) || undefined,
                        })
                      }
                    />
                  </td>
                )}
                <td className="px-4 py-3">
                  <div className="flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => onRemove(index)}
                      disabled={documents.length <= 1}
                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                      title="Удалить реализацию"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={onAdd}
        className="flex w-full items-center justify-center gap-2 border-t border-dashed border-slate-200 bg-slate-50/50 px-4 py-4 text-sm font-medium text-brand-600 transition-colors hover:bg-brand-50/50"
      >
        <Plus className="h-4 w-4" />
        Добавить ещё одну реализацию
      </button>
    </div>
  );
}
