import { FAQ_ITEMS } from "@/lib/seo";

export function SeoContent() {
  return (
    <>
      <section className="section-card space-y-3 text-sm leading-relaxed text-slate-600">
        <div>
          <p className="section-label">О сервисе</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">
            Расчёт неустойки по закону и по договору
          </h2>
        </div>
        <p>
          <strong className="font-medium text-slate-800">Капает.рф</strong> —
          бесплатный калькулятор неустойки для расчёта процентов за просрочку
          оплаты. Можно считать неустойку по{" "}
          <strong className="font-medium text-slate-800">ст. 395 ГК РФ</strong>{" "}
          или по договорному проценту за день — и сразу получить детализацию для
          претензии или суда.
        </p>
        <p>
          В режиме статьи 395 ГК РФ учитываются ставка рефинансирования, средние
          ставки по вкладам по федеральному округу и ключевая ставка ЦБ на
          соответствующие периоды. В договорном режиме неустойка считается по
          проценту за каждый день просрочки, который указан в договоре.
        </p>
        <p>
          Можно внести несколько реализаций и платежей: оплаты распределяются
          автоматически, поддерживается отсрочка в календарных или рабочих днях.
          Готовый расчёт неустойки скачивается в Excel — с периодами, формулами
          и итоговой суммой.
        </p>
      </section>

      <section className="section-card space-y-4">
        <div>
          <p className="section-label">FAQ</p>
          <h2 className="mt-1 text-lg font-semibold text-slate-900">
            Частые вопросы
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {FAQ_ITEMS.map((item) => (
            <details key={item.question} className="group py-3 first:pt-0 last:pb-0">
              <summary className="cursor-pointer list-none text-sm font-medium text-slate-900 marker:content-none [&::-webkit-details-marker]:hidden">
                <span className="flex items-start justify-between gap-3">
                  {item.question}
                  <span className="mt-0.5 shrink-0 text-slate-400 transition-transform group-open:rotate-45">
                    +
                  </span>
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
