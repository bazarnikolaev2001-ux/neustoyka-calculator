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
    <aside className="summary-panel border-l-4 border-l-brand-500">
      <p className="section-label">Итог</p>
      <h2 className="mt-1 text-lg font-semibold text-slate-900">Итоговый расчёт</h2>

      <div className="mt-6 flex flex-1 flex-col">
        <p className="text-sm text-slate-500">Сумма неустойки</p>
        {hasResult && grandTotal !== null ? (
          <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight text-brand-600 sm:text-5xl">
            {formatMoney(grandTotal)} ₽
          </p>
        ) : (
          <div className="mt-2">
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-slate-200 sm:text-4xl">
              0,00 ₽
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Заполните данные и нажмите «Рассчитать неустойку»
            </p>
          </div>
        )}

        {hasResult && (
          <span className="mt-4 inline-flex w-fit items-center rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">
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
            className={hasResult ? "btn-primary w-full" : "btn-secondary w-full"}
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
