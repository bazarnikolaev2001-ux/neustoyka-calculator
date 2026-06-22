"use client";

import {
  Calculator,
  Download,
  FileSpreadsheet,
  Scale,
  Settings2,
} from "lucide-react";
import { useCallback, useState } from "react";
import { DocumentCard } from "@/components/DocumentCard";
import { PaymentAllocationPreview } from "@/components/PaymentAllocationPreview";
import { PasteInput } from "@/components/PasteInput";
import { PaymentsSection } from "@/components/PaymentsSection";
import { ResultsTable } from "@/components/ResultsTable";
import { calculateAll } from "@/lib/calculator";
import { FEDERAL_DISTRICT_LABELS } from "@/lib/cbr/deposit-rates-by-district";
import { buildGk395RateTimeline } from "@/lib/cbr/fetch-rates";
import { downloadExcel, exportToExcel } from "@/lib/excel-export";
import { formatDateRu, todayIso } from "@/lib/format";
import { allocatePayments, computeBalanceSummary } from "@/lib/payments";
import type {
  CalculationMode,
  CalculationResult,
  CalculationSettings,
  CbrRateEntry,
  DebtDocument,
  FederalDistrict,
  Gk395DayCountMode,
  PaymentEntry,
} from "@/lib/types";
import { generateId } from "@/lib/utils";

const emptyDocument = (): DebtDocument => ({
  id: generateId(),
  debtDate: todayIso(),
  documentName: "УПД №1",
  amount: 0,
  payments: [],
});

type DataInputMode = "manual" | "paste";

export function CalculatorApp() {
  const [realizationsMode, setRealizationsMode] = useState<DataInputMode>("manual");
  const [paymentsMode, setPaymentsMode] = useState<DataInputMode>("manual");
  const [mode, setMode] = useState<CalculationMode>("gk395");
  const [calculationDate, setCalculationDate] = useState(todayIso());
  const [contractDailyPercent, setContractDailyPercent] = useState(1);
  const [federalDistrict, setFederalDistrict] =
    useState<FederalDistrict>("central");
  const [useFixedRefinancingRate, setUseFixedRefinancingRate] = useState(false);
  const [gk395DayCountMode, setGk395DayCountMode] =
    useState<Gk395DayCountMode>("calendar");
  const [documents, setDocuments] = useState<DebtDocument[]>([emptyDocument()]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [ratesInfo, setRatesInfo] = useState<string>("");
  const [ratesWarning, setRatesWarning] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);

  const settings: CalculationSettings = {
    mode,
    calculationDate,
    contractDailyPercent: mode === "contract" ? contractDailyPercent : undefined,
    federalDistrict: mode === "gk395" ? federalDistrict : undefined,
    useFixedRefinancingRate:
      mode === "gk395" ? useFixedRefinancingRate : undefined,
    gk395DayCountMode: mode === "gk395" ? gk395DayCountMode : undefined,
  };

  const runAllocation = useCallback(() => {
    if (payments.length === 0) return null;
    return allocatePayments(documents, payments);
  }, [documents, payments]);

  const handleCalculate = useCallback(async () => {
    setLoading(true);
    setCalcError(null);
    try {
      const allocated = runAllocation();
      const docsWithPayments = allocated?.documents ?? documents;

      const minDate = docsWithPayments.reduce(
        (min, d) => (d.debtDate < min ? d.debtDate : min),
        docsWithPayments[0]?.debtDate ?? calculationDate
      );

      let cbrRates: CbrRateEntry[] = [];
      let ratesSource: CalculationResult["ratesSource"] = "fallback";
      let ratesLoadedAt: string | undefined;

      if (mode === "gk395") {
        const res = await fetch(
          `/api/cbr-rates?from=${minDate}&to=${calculationDate}`
        );
        if (!res.ok) {
          throw new Error(`Не удалось загрузить ставки ЦБ (ошибка ${res.status})`);
        }
        const data = await res.json();
        if (!Array.isArray(data.rates)) {
          throw new Error("Некорректный ответ сервера при загрузке ставок ЦБ");
        }
        const keyRates: CbrRateEntry[] = Array.isArray(data.keyRates)
          ? data.keyRates
          : data.rates;
        cbrRates = buildGk395RateTimeline(keyRates, { federalDistrict });
        ratesSource = data.source;
        ratesLoadedAt = data.fetchedAt;

        const sourceLabel =
          data.source === "cbr"
            ? "загружены с cbr.ru"
            : data.source === "cache"
              ? "из кэша (cbr.ru)"
              : "резервные данные";
        setRatesInfo(
          `Ставки ЦБ ${sourceLabel}, актуально на ${formatDateRu(data.fetchedAt.slice(0, 10))}`
        );
        setRatesWarning(data.source === "fallback");
      } else {
        setRatesInfo("");
        setRatesWarning(false);
      }

      const docResults = calculateAll(docsWithPayments, settings, cbrRates);
      const grandTotal = docResults.reduce((s, d) => s + d.totalPenalty, 0);
      const { remainingDebt, overpayment } = computeBalanceSummary(
        documents,
        payments
      );

      setResult({
        settings,
        documents: docResults,
        grandTotal,
        remainingDebt,
        overpayment,
        ratesLoadedAt,
        ratesSource,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Не удалось выполнить расчёт";
      setCalcError(message);
      setResult(null);
    } finally {
      setLoading(false);
    }
  }, [documents, payments, settings, mode, calculationDate, runAllocation]);

  const handleExport = async () => {
    if (!result) return;
    const blob = await exportToExcel(result);
    downloadExcel(blob, `neustoyka_${calculationDate}.xlsx`);
  };

  const handlePasteRealizations = (parsed: DebtDocument[]) => {
    setDocuments(parsed);
    setRealizationsMode("manual");
    setResult(null);
  };

  const handlePastePayments = (parsed: PaymentEntry[]) => {
    setPayments((prev) => [...prev, ...parsed]);
    setPaymentsMode("manual");
    setResult(null);
  };

  const addDocument = () => setDocuments([...documents, emptyDocument()]);

  const updateDocument = (index: number, doc: DebtDocument) => {
    const next = [...documents];
    next[index] = doc;
    setDocuments(next);
  };

  const removeDocument = (index: number) => {
    setDocuments(documents.filter((_, i) => i !== index));
  };

  const previewAllocation = payments.length > 0 ? runAllocation() : null;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Калькулятор неустойки
              </h1>
              <p className="text-sm text-slate-500">
                Расчёт для суда и претензии · экспорт в Excel
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <section className="section-card space-y-5">
          <div className="flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-semibold">Параметры расчёта</h2>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <fieldset className="space-y-3">
              <legend className="text-sm font-medium text-slate-700">
                Способ расчёта неустойки
              </legend>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-4 transition-colors has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50/50">
                <input
                  type="radio"
                  name="mode"
                  checked={mode === "gk395"}
                  onChange={() => setMode("gk395")}
                  className="mt-1"
                />
                <div>
                  <span className="font-medium text-slate-900">Ст. 395 ГК РФ</span>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Рефинансирование → вклады по ФО (2015–2016) → ключевая ставка
                  </p>
                </div>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-4 transition-colors has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50/50">
                <input
                  type="radio"
                  name="mode"
                  checked={mode === "contract"}
                  onChange={() => setMode("contract")}
                  className="mt-1"
                />
                <div>
                  <span className="font-medium text-slate-900">По договору</span>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Задолженность × дни × % в день
                  </p>
                </div>
              </label>
            </fieldset>

            <div className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">
                  Расчёт на дату
                </span>
                <input
                  type="date"
                  className="input-field"
                  value={calculationDate}
                  onChange={(e) => setCalculationDate(e.target.value)}
                />
              </label>

              {mode === "contract" && (
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">
                    Процент в день (%)
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    className="input-field"
                    value={contractDailyPercent}
                    onChange={(e) =>
                      setContractDailyPercent(parseFloat(e.target.value) || 0)
                    }
                  />
                </label>
              )}

              {mode === "gk395" && (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-sm font-medium text-slate-700">
                      Федеральный округ
                    </span>
                    <select
                      className="input-field"
                      value={federalDistrict}
                      onChange={(e) =>
                        setFederalDistrict(e.target.value as FederalDistrict)
                      }
                    >
                      {(
                        Object.entries(FEDERAL_DISTRICT_LABELS) as [
                          FederalDistrict,
                          string,
                        ][]
                      ).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <p className="text-xs text-slate-500">
                      Для средних ставок по вкладам (01.06.2015–31.07.2016)
                    </p>
                  </label>

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium text-slate-700">
                      Подсчёт дней
                    </legend>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name="dayCount"
                        checked={gk395DayCountMode === "calendar"}
                        onChange={() => setGk395DayCountMode("calendar")}
                      />
                      Календарные дни (365 / 366)
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name="dayCount"
                        checked={gk395DayCountMode === "bank360"}
                        onChange={() => setGk395DayCountMode("bank360")}
                      />
                      30 дней в месяце, делитель 360
                    </label>
                  </fieldset>

                  <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={useFixedRefinancingRate}
                      onChange={(e) =>
                        setUseFixedRefinancingRate(e.target.checked)
                      }
                    />
                    <span>
                      Фиксированная ставка рефинансирования на дату долга до
                      01.06.2015
                      <span className="mt-0.5 block text-xs text-slate-500">
                        Позиция ВАС: одна ставка на весь период до реформы ст. 395
                      </span>
                    </span>
                  </label>
                </>
              )}
            </div>
          </div>

          {ratesInfo && mode === "gk395" && (
            <div className="space-y-2">
              <p className="rounded-lg bg-slate-50 px-4 py-2 text-xs text-slate-600">
                {ratesInfo}
              </p>
              {ratesWarning && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
                  Ставки ЦБ не загружены с cbr.ru — используются резервные данные.
                  Расчёт по ст. 395 может быть неточным.
                </p>
              )}
            </div>
          )}
        </section>

        {/* Реализации */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900">Реализации</h2>
            <div className="flex gap-1 rounded-lg bg-white p-1 shadow-card">
              <button
                type="button"
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  realizationsMode === "manual"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
                onClick={() => setRealizationsMode("manual")}
              >
                Карточки
              </button>
              <button
                type="button"
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  realizationsMode === "paste"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
                onClick={() => setRealizationsMode("paste")}
              >
                Вставка
              </button>
            </div>
          </div>

          {realizationsMode === "paste" ? (
            <PasteInput mode="realizations" onApply={handlePasteRealizations} />
          ) : (
            <div className="space-y-4">
              {documents.map((doc, i) => (
                <DocumentCard
                  key={doc.id}
                  document={doc}
                  index={i}
                  showContractPercent={mode === "contract"}
                  onChange={(d) => updateDocument(i, d)}
                  onRemove={() => removeDocument(i)}
                  canRemove={documents.length > 1}
                />
              ))}
              <button type="button" onClick={addDocument} className="btn-secondary w-full">
                <FileSpreadsheet className="h-4 w-4" />
                Добавить реализацию
              </button>
            </div>
          )}
        </div>

        {/* Платежи */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-slate-900">Платежи</h2>
            <div className="flex gap-1 rounded-lg bg-white p-1 shadow-card">
              <button
                type="button"
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  paymentsMode === "manual"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
                onClick={() => setPaymentsMode("manual")}
              >
                Список
              </button>
              <button
                type="button"
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  paymentsMode === "paste"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
                onClick={() => setPaymentsMode("paste")}
              >
                Вставка
              </button>
            </div>
          </div>

          {paymentsMode === "paste" ? (
            <PasteInput mode="payments" onApply={handlePastePayments} />
          ) : (
            <PaymentsSection
              payments={payments}
              onChange={setPayments}
            />
          )}

          {previewAllocation && (
            <PaymentAllocationPreview
              allocations={previewAllocation.allocations}
              unallocated={previewAllocation.unallocated}
            />
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            className="btn-primary flex-1"
            onClick={handleCalculate}
            disabled={loading || documents.length === 0}
          >
            <Calculator className="h-4 w-4" />
            {loading ? "Расчёт…" : "Рассчитать"}
          </button>
          {result && (
            <button type="button" className="btn-secondary flex-1" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Скачать Excel
            </button>
          )}
        </div>

        {calcError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {calcError}
          </div>
        )}

        {result && (
          <ResultsTable
            results={result.documents}
            grandTotal={result.grandTotal}
            remainingDebt={result.remainingDebt}
            overpayment={result.overpayment}
            calculationDate={result.settings.calculationDate}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        Калькулятор неустойки · MVP · данные не сохраняются на сервере
      </footer>
    </div>
  );
}
