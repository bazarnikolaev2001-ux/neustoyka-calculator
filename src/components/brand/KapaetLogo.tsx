"use client";

import { KapaetDropIcon } from "./KapaetDropIcon";

type Props = {
  variant?: "header" | "footer";
  className?: string;
};

export function KapaetLogo({ variant = "header", className = "" }: Props) {
  const isFooter = variant === "footer";

  if (isFooter) {
    return (
      <div
        className={`flex flex-col items-center text-center ${className}`}
        aria-label="Капает.рф — расчёт неустойки"
      >
        <div className="flex items-center gap-3">
          <KapaetDropIcon size={44} className="shrink-0" />
          <div className="text-left leading-tight">
            <span className="block text-2xl font-bold tracking-tight text-slate-900">
              Капает.рф
            </span>
            <span className="block text-sm text-slate-500">расчёт неустойки</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-3 ${className}`}
      aria-label="Капает.рф — расчёт неустойки"
    >
      <KapaetDropIcon size={48} className="shrink-0" />
      <div className="min-w-0 text-left leading-tight">
        <span className="block text-[1.35rem] font-bold tracking-tight text-slate-900">
          Капает.рф
        </span>
        <span className="block text-[0.8rem] text-slate-500">
          расчёт неустойки
        </span>
      </div>
    </div>
  );
}
