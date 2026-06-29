"use client";

import { AlertCircle, CheckCircle2, ClipboardPaste } from "lucide-react";
import { useState } from "react";
import { formatDateRu, formatMoney } from "@/lib/format";
import {
  smartParsePayments,
  smartParseRealizations,
  type ParsedPaymentRow,
  type ParsedRow,
} from "@/lib/paste-parser";
import type { DebtDocument, PaymentEntry } from "@/lib/types";

type Props =
  | {
      mode: "realizations";
      onApply: (documents: DebtDocument[]) => void;
    }
  | {
      mode: "payments";
      onApply: (payments: PaymentEntry[]) => void;
    };

export function PasteInput(props: Props) {
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<ParsedRow[] | ParsedPaymentRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [success, setSuccess] = useState<string | null>(null);

  const isPayments = props.mode === "payments";

  const updateFromText = (value: string) => {
    setText(value);
    setSuccess(null);

    if (isPayments) {
      const result = smartParsePayments(value);
      setPreview(result.rows);
      setErrors(value.trim() ? result.errors : []);
    } else {
      const result = smartParseRealizations(value);
      setPreview(result.rows);
      setErrors(value.trim() ? result.errors : []);
    }
  };

  const handleApply = () => {
    if (isPayments) {
      const result = smartParsePayments(text);
      if (result.payments.length > 0) {
        props.onApply(result.payments);
        setSuccess(`Добавлено платежей: ${result.payments.length}`);
        setErrors(result.errors);
      } else {
        setErrors(
          result.errors.length > 0
            ? result.errors
            : ["Не удалось создать платежи из вставленных данных."]
        );
        setSuccess(null);
      }
    } else {
      const result = smartParseRealizations(text);
      if (result.documents.length > 0) {
        props.onApply(result.documents);
        setSuccess(`Добавлено реализаций: ${result.documents.length}`);
        setErrors(result.errors);
      } else {
        setErrors(
          result.errors.length > 0
            ? result.errors
            : ["Не удалось создать реализации из вставленных данных."]
        );
        setSuccess(null);
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    e.preventDefault();
    updateFromText(e.clipboardData.getData("text/plain"));
  };

  const validCount = preview.filter((r) => r.date && r.amount !== null).length;

  return (
    <div className="section-card space-y-4">
      <div className="flex items-center gap-2">
        <ClipboardPaste className="h-5 w-5 text-brand-600" />
        <h3 className="text-lg font-semibold">
          {isPayments ? "Вставка платежей" : "Вставка реализаций"}
        </h3>
      </div>

      <p className="text-sm text-slate-600">
        {isPayments ? (
          <>
            Каждая строка: <strong>дата</strong> → <strong>платежное поручение</strong> →{" "}
            <strong>сумма платежа</strong>. Привязка к реализациям — автоматически.
          </>
        ) : (
          <>
            Каждая строка: <strong>дата возникновения</strong> → <strong>документ</strong>{" "}
            (УПД, необязательно) → <strong>сумма</strong>. Без документа: только дата и сумма.
          </>
        )}{" "}
        Вставьте через{" "}
        <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs">
          Ctrl+V
        </kbd>
        .
      </p>

      <textarea
        className="input-field min-h-[140px] resize-y font-mono text-xs leading-relaxed"
        placeholder={
          isPayments
            ? "26.06.25\tПлатежное поручение №680 от 26.06.2025\t56700.00"
            : "27.06.2025\tУПД №ЦБ-10049 от 27.06.2025\t49005"
        }
        value={text}
        onChange={(e) => updateFromText(e.target.value)}
        onPaste={handlePaste}
      />

      {errors.length > 0 && (
        <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <ul className="list-inside list-disc space-y-0.5">
            {errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {success && (
        <div className="flex gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {preview.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">
            Распознано строк: {validCount} из {preview.length}
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left">
                  <th className="px-3 py-2 font-medium">Дата</th>
                  <th className="px-3 py-2 font-medium">
                    {isPayments ? "Платежное поручение" : "Документ"}
                  </th>
                  <th className="px-3 py-2 font-medium">
                    {isPayments ? "Сумма платежа" : "Сумма"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => {
                  const ok = row.date && row.amount !== null;
                  const payRow = isPayments ? (row as ParsedPaymentRow) : null;
                  return (
                    <tr
                      key={i}
                      className={`border-t border-slate-100 ${ok ? "" : "bg-red-50/50"}`}
                    >
                      <td className="px-3 py-2">
                        {row.date ? formatDateRu(row.date) : "—"}
                      </td>
                      <td className="px-3 py-2 text-slate-600">
                        {isPayments
                          ? payRow?.documentRef || "—"
                          : row.document || "—"}
                      </td>
                      <td className="px-3 py-2 tabular-nums">
                        {row.amount !== null ? formatMoney(row.amount) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <button
        type="button"
        className="btn-primary"
        disabled={!text.trim() || validCount === 0}
        onClick={handleApply}
      >
        Применить данные
      </button>
    </div>
  );
}
