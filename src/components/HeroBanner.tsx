import { KapaetDropIcon } from "@/components/brand/KapaetDropIcon";

const BADGES = ["Ст. 395 ГК РФ", "По договору", "Excel"];

export function HeroBanner() {
  return (
    <section className="hero-banner">
      <KapaetDropIcon
        size={120}
        className="pointer-events-none absolute -right-4 top-1/2 hidden -translate-y-1/2 opacity-10 lg:block"
      />

      <div className="relative space-y-4">
        <div className="max-w-prose space-y-2">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Калькулятор неустойки — ст. 395 ГК РФ и по договору
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Расчёт неустойки онлайн для претензии и суда: по статье 395 ГК РФ
            или по проценту из договора, со ставками ЦБ и учётом платежей.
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
