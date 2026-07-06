import { KapaetDropIcon } from "@/components/brand/KapaetDropIcon";

const BADGES = ["Ставки ЦБ", "FIFO-платежи", "Excel"];

export function HeroBanner() {
  return (
    <section className="hero-banner">
      <KapaetDropIcon
        size={120}
        className="pointer-events-none absolute -right-4 top-1/2 hidden -translate-y-1/2 opacity-10 lg:block"
      />

      <div className="relative space-y-4">
        <div className="max-w-prose space-y-2">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Рассчитайте неустойку
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Точный расчёт для суда и претензии — ставки ЦБ, средние по вкладам и
            автоматическое распределение платежей.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {BADGES.map((label) => (
            <span key={label} className="badge">
              {label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
