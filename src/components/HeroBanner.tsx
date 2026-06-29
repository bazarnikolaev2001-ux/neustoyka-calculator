import { FileSpreadsheet, Sparkles, Zap } from "lucide-react";

export function HeroBanner() {
  return (
    <section className="hero-banner">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl space-y-1">
          <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
            Рассчитайте неустойку
          </h2>
          <p className="text-sm text-slate-600">
            Точный расчёт для суда и претензии с учётом ставок ЦБ, средних ставок
            по вкладам и распределения платежей
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="stat-chip">
            <FileSpreadsheet className="h-5 w-5 text-brand-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Несколько реализаций</p>
              <p className="text-xs text-slate-500">и автоматическое FIFO</p>
            </div>
          </div>
          <div className="stat-chip">
            <Zap className="h-5 w-5 text-brand-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Ставки с cbr.ru</p>
              <p className="text-xs text-slate-500">рефинансирование и ключевая</p>
            </div>
          </div>
          <div className="stat-chip">
            <Sparkles className="h-5 w-5 text-violet-500" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Экспорт в Excel</p>
              <p className="text-xs text-slate-500">одним кликом</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
