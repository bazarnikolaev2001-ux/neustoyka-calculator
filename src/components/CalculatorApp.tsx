"use client";

import {
  Calculator,
  CircleHelp,
  Download,
  FilePenLine,
  Lightbulb,
  RotateCcw,
  Scale,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DateInput } from "@/components/DateInput";
import { DecimalInput } from "@/components/DecimalInput";
import { FeedbackModal } from "@/components/FeedbackModal";
import { KapaetLogo } from "@/components/brand/KapaetLogo";
import { HeroBanner } from "@/components/HeroBanner";
import { PaymentAllocationPreview } from "@/components/PaymentAllocationPreview";
import { PasteInput } from "@/components/PasteInput";
import { PaymentsSection } from "@/components/PaymentsSection";
import { RealizationsTable } from "@/components/RealizationsTable";
import { ResultsTable } from "@/components/ResultsTable";
import { SeoContent } from "@/components/SeoContent";
import { SummaryPanel } from "@/components/SummaryPanel";
import { calculateAll } from "@/lib/calculator";
import { FEDERAL_DISTRICT_LABELS } from "@/lib/cbr/deposit-rates-by-district";
import { buildGk395RateTimeline } from "@/lib/cbr/fetch-rates";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft-storage";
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
  DeferralDayCountMode,
  PaymentEntry,
} from "@/lib/types";
import { generateId } from "@/lib/utils";
import { validateInput } from "@/lib/validate-input";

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
  const [useDeferral, setUseDeferral] = useState(false);
  const [deferralDays, setDeferralDays] = useState(30);
  const [deferralDayCountMode, setDeferralDayCountMode] =
    useState<DeferralDayCountMode>("calendar");
  const [documents, setDocuments] = useState<DebtDocument[]>([emptyDocument()]);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [ratesInfo, setRatesInfo] = useState<string>("");
  const [ratesWarning, setRatesWarning] = useState(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [draftReady, setDraftReady] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const settings: CalculationSettings = useMemo(
    () => ({
      mode,
      calculationDate,
      contractDailyPercent:
        mode === "contract" ? contractDailyPercent : undefined,
      federalDistrict: mode === "gk395" ? federalDistrict : undefined,
      useFixedRefinancingRate:
        mode === "gk395" ? useFixedRefinancingRate : undefined,
      gk395DayCountMode: mode === "gk395" ? gk395DayCountMode : undefined,
      useDeferral,
      deferralDays: useDeferral ? deferralDays : 0,
      deferralDayCountMode: useDeferral ? deferralDayCountMode : undefined,
    }),
    [
      mode,
      calculationDate,
      contractDailyPercent,
      federalDistrict,
      useFixedRefinancingRate,
      gk395DayCountMode,
      useDeferral,
      deferralDays,
      deferralDayCountMode,
    ]
  );

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setMode(draft.mode);
      setCalculationDate(draft.calculationDate);
      setContractDailyPercent(draft.contractDailyPercent);
      setFederalDistrict(draft.federalDistrict);
      setUseFixedRefinancingRate(draft.useFixedRefinancingRate);
      setGk395DayCountMode(draft.gk395DayCountMode);
      setUseDeferral(draft.useDeferral);
      setDeferralDays(draft.deferralDays);
      setDeferralDayCountMode(draft.deferralDayCountMode);
      if (draft.documents.length > 0) {
        setDocuments(draft.documents);
      }
      setPayments(draft.payments);
    }
    setDraftReady(true);
  }, []);

  useEffect(() => {
    if (!draftReady) return;
    const timer = window.setTimeout(() => {
      saveDraft({
        version: 1,
        mode,
        calculationDate,
        contractDailyPercent,
        federalDistrict,
        useFixedRefinancingRate,
        gk395DayCountMode,
        useDeferral,
        deferralDays,
        deferralDayCountMode,
        documents,
        payments,
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [
    draftReady,
    mode,
    calculationDate,
    contractDailyPercent,
    federalDistrict,
    useFixedRefinancingRate,
    gk395DayCountMode,
    useDeferral,
    deferralDays,
    deferralDayCountMode,
    documents,
    payments,
  ]);

  useEffect(() => {
    if (!draftReady) return;
    setResult(null);
    setRatesInfo("");
    setRatesWarning(false);
  }, [
    draftReady,
    documents,
    payments,
    mode,
    calculationDate,
    contractDailyPercent,
    federalDistrict,
    useFixedRefinancingRate,
    gk395DayCountMode,
    useDeferral,
    deferralDays,
    deferralDayCountMode,
  ]);

  const runAllocation = useCallback(() => {
    if (payments.length === 0) return null;
    return allocatePayments(documents, payments);
  }, [documents, payments]);

  const handleCalculate = useCallback(async () => {
    const validationErrors = validateInput(documents, payments, settings);
    if (validationErrors.length > 0) {
      setCalcError(validationErrors.join(" "));
      setResult(null);
      return;
    }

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
  }, [documents, payments, settings, mode, calculationDate, federalDistrict, runAllocation]);

  const handleExport = async () => {
    if (!result) return;
    try {
      const res = await fetch("/api/export-excel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result),
      });
      if (!res.ok) {
        throw new Error("Не удалось сформировать Excel");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kapaet_${calculationDate}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Не удалось скачать Excel";
      setCalcError(message);
    }
  };

  const handleClearAll = () => {
    clearDraft();
    setDocuments([emptyDocument()]);
    setPayments([]);
    setResult(null);
    setCalcError(null);
    setRatesInfo("");
    setRatesWarning(false);
  };

  const handlePasteRealizations = (parsed: DebtDocument[]) => {
    setDocuments(parsed);
    setRealizationsMode("manual");
  };

  const handlePastePayments = (parsed: PaymentEntry[]) => {
    setPayments((prev) => [...prev, ...parsed]);
    setPaymentsMode("manual");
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

  const scrollToHelp = () => {
    document.getElementById("help")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="page-shell">
      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
      />
      <header className="border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <KapaetLogo variant="header" className="shrink-0" />

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => setFeedbackOpen(true)}
            >
              <Lightbulb className="h-4 w-4" />
              Предложение
            </button>
            <button type="button" className="btn-ghost" onClick={scrollToHelp}>
              <CircleHelp className="h-4 w-4" />
              Справка
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={handleExport}
              disabled={!result}
            >
              <Download className="h-4 w-4" />
              Экспорт в Excel
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <HeroBanner />

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="section-card space-y-4 lg:col-span-2">
            <div>
              <p className="section-label">Настройки</p>
              <h2 className="mt-1 text-lg font-semibold text-slate-900">
                Параметры расчёта
              </h2>
            </div>

            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="sr-only">Способ расчёта</legend>
              <label className="mode-card">
                <input
                  type="radio"
                  name="mode"
                  checked={mode === "gk395"}
                  onChange={() => setMode("gk395")}
                />
                <div className="mode-card-icon bg-brand-100 text-brand-600">
                  <Scale className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-slate-900">Ст. 395 ГК РФ</span>
                  <p className="mt-1 text-xs text-slate-500">
                    Рефинансирование → вклады по ФО → ключевая ставка
                  </p>
                </div>
              </label>

              <label className="mode-card">
                <input
                  type="radio"
                  name="mode"
                  checked={mode === "contract"}
                  onChange={() => setMode("contract")}
                />
                <div className="mode-card-icon bg-slate-100 text-slate-600">
                  <FilePenLine className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-slate-900">По договору</span>
                  <p className="mt-1 text-xs text-slate-500">
                    Задолженность × дни × % в день
                  </p>
                </div>
              </label>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-sm font-medium text-slate-700">
                  Расчёт на дату
                </span>
                <DateInput
                  value={calculationDate}
                  onChange={setCalculationDate}
                />
              </label>

              {mode === "contract" && (
                <label className="block space-y-1.5">
                  <span className="text-sm font-medium text-slate-700">
                    Процент в день (%)
                  </span>
                  <DecimalInput
                    className="input-field"
                    placeholder="0,1"
                    value={contractDailyPercent}
                    onChange={(v) => setContractDailyPercent(v ?? 0)}
                  />
                </label>
              )}

              {mode === "gk395" && (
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
                </label>
              )}
            </div>

            <div className="space-y-4 rounded-xl border border-slate-200/60 bg-slate-50/60 p-4">
              <p className="text-sm font-medium text-slate-700">
                Начало просрочки
              </p>
              <p className="text-xs text-slate-500">
                День реализации не включается в расчёт — неустойка начисляется со
                следующего дня.
              </p>
              <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={useDeferral}
                  onChange={(e) => setUseDeferral(e.target.checked)}
                />
                <span>Отсрочка платежа по договору</span>
              </label>
              {useDeferral && (
                <div className="mt-2 space-y-4 border-t border-slate-200/80 pt-4">
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium text-slate-700">
                      Тип дней отсрочки
                    </legend>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name="deferralDayCount"
                        checked={deferralDayCountMode === "calendar"}
                        onChange={() => setDeferralDayCountMode("calendar")}
                      />
                      Календарные дни
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
                      <input
                        type="radio"
                        name="deferralDayCount"
                        checked={deferralDayCountMode === "working"}
                        onChange={() => setDeferralDayCountMode("working")}
                      />
                      Рабочие дни (пн–пт)
                    </label>
                  </fieldset>

                  <div className="space-y-2">
                    <label
                      htmlFor="deferral-days"
                      className="block text-sm font-medium text-slate-700"
                    >
                      Количество дней отсрочки
                    </label>
                    <input
                      id="deferral-days"
                      type="number"
                      min={0}
                      step={1}
                      className="input-field w-full max-w-[11rem]"
                      value={deferralDays}
                      onChange={(e) =>
                        setDeferralDays(
                          Math.max(0, parseInt(e.target.value, 10) || 0)
                        )
                      }
                    />
                    <p className="text-xs leading-relaxed text-slate-500">
                      {deferralDayCountMode === "calendar"
                        ? "Считаются календарные дни с даты реализации. Первый день начисления — на следующий день после окончания отсрочки."
                        : "Считаются рабочие дни (без субботы и воскресенья). Первый день начисления — на следующий день после окончания отсрочки."}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {mode === "gk395" && (
              <div className="space-y-4 rounded-xl border border-slate-200/60 bg-slate-50/60 p-4">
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
              </div>
            )}

            {ratesInfo && mode === "gk395" && (
              <div className="space-y-2">
                <p className="rounded-xl bg-brand-50 px-4 py-2 text-xs text-brand-800">
                  {ratesInfo}
                </p>
                {ratesWarning && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
                    Ставки ЦБ не загружены с cbr.ru — используются резервные
                    данные. Расчёт по ст. 395 может быть неточным.
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row">
              <button
                type="button"
                className="btn-primary flex-1"
                onClick={handleCalculate}
                disabled={loading || documents.length === 0}
              >
                <Calculator className="h-4 w-4" />
                {loading ? "Расчёт…" : "Рассчитать неустойку"}
              </button>
              <button
                type="button"
                className="btn-ghost shrink-0"
                onClick={handleClearAll}
              >
                <RotateCcw className="h-4 w-4" />
                Очистить всё
              </button>
            </div>
          </section>

          <SummaryPanel
            grandTotal={result?.grandTotal ?? null}
            hasResult={!!result}
            loading={loading}
            onExport={handleExport}
          />
        </div>

        <section className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <div>
                <p className="section-label">Данные</p>
                <h2 className="text-lg font-semibold text-slate-900">Реализации</h2>
              </div>
              <span className="badge mt-3">{documents.length}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex gap-1 rounded-xl bg-white p-1 shadow-card ring-1 ring-slate-200/80">
                <button
                  type="button"
                  className={`tab-pill ${
                    realizationsMode === "manual"
                      ? "tab-pill-active"
                      : "tab-pill-inactive"
                  }`}
                  onClick={() => setRealizationsMode("manual")}
                >
                  Таблица
                </button>
                <button
                  type="button"
                  className={`tab-pill ${
                    realizationsMode === "paste"
                      ? "tab-pill-active"
                      : "tab-pill-inactive"
                  }`}
                  onClick={() => setRealizationsMode("paste")}
                >
                  Вставка
                </button>
              </div>
              <button type="button" onClick={addDocument} className="btn-primary">
                + Добавить реализацию
              </button>
            </div>
          </div>

          {realizationsMode === "paste" ? (
            <PasteInput mode="realizations" onApply={handlePasteRealizations} />
          ) : (
            <RealizationsTable
              documents={documents}
              showContractPercent={mode === "contract"}
              onChange={updateDocument}
              onRemove={removeDocument}
              onAdd={addDocument}
            />
          )}
        </section>

        <section className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="section-label">Данные</p>
              <h2 className="text-lg font-semibold text-slate-900">Платежи</h2>
            </div>
            <div className="flex gap-1 rounded-xl bg-white p-1 shadow-card ring-1 ring-slate-200/80">
              <button
                type="button"
                className={`tab-pill ${
                  paymentsMode === "manual"
                    ? "tab-pill-active"
                    : "tab-pill-inactive"
                }`}
                onClick={() => setPaymentsMode("manual")}
              >
                Список
              </button>
              <button
                type="button"
                className={`tab-pill ${
                  paymentsMode === "paste"
                    ? "tab-pill-active"
                    : "tab-pill-inactive"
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
            <PaymentsSection payments={payments} onChange={setPayments} />
          )}

          {previewAllocation && (
            <PaymentAllocationPreview
              allocations={previewAllocation.allocations}
              unallocated={previewAllocation.unallocated}
            />
          )}
        </section>

        {calcError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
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

        <SeoContent />

        <section id="help" className="section-card scroll-mt-8 space-y-3 text-sm text-slate-600">
          <div>
            <p className="section-label">Помощь</p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">Справка</h2>
          </div>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              Режим <strong>ст. 395 ГК РФ</strong> учитывает ставку рефинансирования
              до 01.06.2015, средние ставки по вкладам по федеральному округу с
              01.06.2015 по 31.07.2016 и ключевую ставку ЦБ с 01.08.2016.
            </li>
            <li>
              Неустойка начисляется со дня, следующего за датой реализации. При
              отсрочке можно выбрать календарные или рабочие дни (пн–пт).
            </li>
            <li>
              Платежи распределяются автоматически (FIFO): от старых реализаций к
              новым. Предоплата до даты поставки уменьшает долг без дней просрочки.
            </li>
            <li>
              Для массового ввода используйте вкладки <strong>Вставка</strong> в
              блоках реализаций и платежей.
            </li>
            <li>Данные не сохраняются на сервере — расчёт выполняется локально.</li>
            <li>
              Результат носит справочный характер. Рекомендуем самостоятельно
              проверить расчёт перед использованием в претензии или суде.
            </li>
          </ul>
        </section>
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <KapaetLogo variant="footer" />
          <p className="mx-auto mt-4 max-w-md text-center text-xs text-slate-400">
            Ваши расчёты не сохраняются на сервере и не передаются третьим лицам
          </p>
        </div>
      </footer>
    </div>
  );
}
