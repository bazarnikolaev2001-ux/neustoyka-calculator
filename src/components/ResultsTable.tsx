"use client";

import { Fragment } from "react";
import { formatDateRu, formatMoney, formatPenalty } from "@/lib/format";
import {
  buildReportTitle,
  formatOverpaymentLine,
  formatRemainingDebtLine,
  formatTotalInterestLine,
  formatTotalLine,
} from "@/lib/report-format";
import type { DocumentResult } from "@/lib/types";

type Props = {
  results: DocumentResult[];
  grandTotal: number;
  remainingDebt: number;
  overpayment: number;
  calculationDate: string;
};

export function ResultsTable({
  results,
  grandTotal,
  remainingDebt,
  overpayment,
  calculationDate,
}: Props) {
  if (results.length === 0) return null;

  return (
    <div className="section-card space-y-6">
      <h2 className="text-base font-bold text-slate-900">
        {buildReportTitle(calculationDate)}
      </h2>

      <div className="overflow-x-auto rounded-lg border border-slate-200/80">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="bg-slate-100/80">
              <th
                className="border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700"
                rowSpan={2}
              >
                Задолженность
              </th>
              <th
                className="border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700"
                colSpan={3}
              >
                Период просрочки
              </th>
              <th
                className="border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700"
                rowSpan={2}
              >
                Формула
              </th>
              <th
                className="border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700"
                rowSpan={2}
              >
                Неустойка
              </th>
            </tr>
            <tr className="bg-slate-100/80">
              <th className="border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-600">
                с
              </th>
              <th className="border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-600">
                по
              </th>
              <th className="border border-slate-200 px-2 py-1.5 text-xs font-medium text-slate-600">
                дней
              </th>
            </tr>
          </thead>
          <tbody>
            {results.map((docResult) => (
              <Fragment key={docResult.document.id}>
                <tr>
                  <td
                    className="border border-slate-200 bg-white px-4 py-3 text-sm font-semibold leading-snug text-accent-red"
                    colSpan={6}
                  >
                    {docResult.title}
                  </td>
                </tr>

                {docResult.rows.map((row, idx) =>
                  row.kind === "period" ? (
                    <tr key={`${docResult.document.id}-p-${idx}`} className="hover:bg-slate-50/50">
                      <td className="border border-slate-200 px-3 py-2 text-right tabular-nums text-slate-900">
                        {formatMoney(row.debt)}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center text-slate-800">
                        {formatDateRu(row.from)}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center text-slate-800">
                        {formatDateRu(row.to)}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center tabular-nums text-slate-800">
                        {row.days}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-left text-slate-600">
                        {row.formula}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-right tabular-nums font-medium text-slate-900">
                        {formatPenalty(row.penalty)}
                      </td>
                    </tr>
                  ) : (
                    <tr key={`${docResult.document.id}-pay-${idx}`} className="bg-amber-50/70">
                      <td className="border border-slate-200 px-3 py-2 text-right tabular-nums text-slate-900">
                        {formatMoney(row.debt)}
                      </td>
                      <td className="border border-slate-200 px-3 py-2 text-center text-slate-800">
                        {formatDateRu(row.date)}
                      </td>
                      <td
                        className="border border-slate-200 px-3 py-2 text-left text-slate-700"
                        colSpan={3}
                      >
                        {row.label}
                      </td>
                      <td className="border border-slate-200 px-3 py-2" />
                    </tr>
                  )
                )}

                <tr className="bg-slate-50/80">
                  <td className="border border-slate-200 px-3 py-2" colSpan={4} />
                  <td
                    className="border border-slate-200 px-3 py-2 text-right font-semibold text-slate-700"
                    colSpan={2}
                  >
                    {formatTotalLine(docResult.totalPenalty)}
                  </td>
                </tr>
              </Fragment>
            ))}

            <tr className="bg-slate-50/80">
              <td className="border border-slate-200 px-3 py-2" colSpan={4} />
              <td
                className="border border-slate-200 px-3 py-2 text-right font-semibold text-slate-800"
                colSpan={2}
              >
                {formatRemainingDebtLine(remainingDebt)}
              </td>
            </tr>
            {overpayment > 0 && (
              <tr className="bg-slate-50/80">
                <td className="border border-slate-200 px-3 py-2" colSpan={4} />
                <td
                  className="border border-slate-200 px-3 py-2 text-right font-semibold text-slate-800"
                  colSpan={2}
                >
                  {formatOverpaymentLine(overpayment)}
                </td>
              </tr>
            )}
            <tr className="bg-brand-50/80">
              <td className="border border-slate-200 px-3 py-2" colSpan={4} />
              <td
                className="border border-slate-200 px-3 py-2 text-right font-semibold text-brand-900"
                colSpan={2}
              >
                {formatTotalInterestLine(grandTotal)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
