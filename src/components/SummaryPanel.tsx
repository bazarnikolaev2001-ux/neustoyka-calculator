import { CheckCircle2, Download } from "lucide-react";
import { formatMoney } from "@/lib/format";

type Props = {
  grandTotal: number | null;
  hasResult: boolean;
  loading: boolean;
  onExport: () => void;
};

const CHECKLIST = [
  "Ставки ЦБ и средние по вкладам по ФО",
  "Корректная логика ст. 395 с 01.06.2015 и 01.08.2016",
  "Экспорт детализации в Excel",
];

export function SummaryPanel({
  grandTotal,
  hasResult,
  loading,
  onExport,
}: Props) {
  return (
    <aside className="section-card flex h-full flex-col">
      <h2 className="text-base font-semibold text-slate-900">Итоговый расчёт</h2>

      <div className="mt-6 flex flex-1 flex-col">
        <p className="text-sm text-slate-500">Сумма неустойки</p>
        <p
          className={`mt-1 text-4xl font-bold tabular-nums tracking-tight ${
            hasResult ? "text-brand-600" : "text-slate-300"
          }`}
        >
          {hasResult && grandTotal !== null
            ? `${formatMoney(grandTotal)} ₽`
            : "—"}
        </p>

        {hasResult && (
          <span className="mt-3 inline-flex w-fit items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
            Готов к использованию в суде
          </span>
        )}

        <ul className="mt-6 space-y-2.5">
          {CHECKLIST.map((item) => (
            <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-auto space-y-2 pt-8">
          <button
            type="button"
            className="btn-secondary w-full"
            onClick={onExport}
            disabled={!hasResult || loading}
          >
            <Download className="h-4 w-4" />
            Скачать Excel
          </button>
        </div>
      </div>
    </aside>
  );
}
