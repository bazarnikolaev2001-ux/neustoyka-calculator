export type CalculationMode = "gk395" | "contract";

/** Федеральный округ для средних ставок по вкладам (01.06.2015–31.07.2016) */
export type FederalDistrict =
  | "central"
  | "northwest"
  | "south"
  | "northCaucasus"
  | "volga"
  | "ural"
  | "siberian"
  | "farEast"
  | "crimea";

/** Календарные дни (365/366) или банковский 30/360 */
export type Gk395DayCountMode = "calendar" | "bank360";

/** Календарные или рабочие дни при расчёте отсрочки */
export type DeferralDayCountMode = "calendar" | "working";

export type Payment = {
  id: string;
  /** Дата учёта в расчёте (не раньше даты реализации) */
  date: string;
  amount: number;
  documentRef: string;
  /** Платёж до даты поставки */
  isPrepayment?: boolean;
};

/** Платёж (глобальный список, привязка к реализациям — автоматически) */
export type PaymentEntry = Payment;

export type DebtDocument = {
  id: string;
  debtDate: string;
  documentName: string;
  amount: number;
  contractDailyPercent?: number;
  payments: Payment[];
};

export type CalculationSettings = {
  mode: CalculationMode;
  calculationDate: string;
  contractDailyPercent?: number;
  /** Средние ставки по вкладам по ФО (июнь 2015 — июль 2016) */
  federalDistrict?: FederalDistrict;
  /** Ставка рефинансирования на дату долга на весь период до 01.06.2015 */
  useFixedRefinancingRate?: boolean;
  /** Способ подсчёта дней для ст. 395 */
  gk395DayCountMode?: Gk395DayCountMode;
  /** Учитывать отсрочку платежа (дни после даты реализации) */
  useDeferral?: boolean;
  /** Календарных дней отсрочки с даты реализации (без дня реализации) */
  deferralDays?: number;
  /** Способ подсчёта дней отсрочки */
  deferralDayCountMode?: DeferralDayCountMode;
};

export type PeriodRow = {
  kind: "period";
  debt: number;
  from: string;
  to: string;
  days: number;
  rate: number;
  formula: string;
  penalty: number;
};

export type PaymentRow = {
  kind: "payment";
  debt: number;
  date: string;
  label: string;
};

export type CalculationRow = PeriodRow | PaymentRow;

export type DocumentResult = {
  document: DebtDocument;
  rows: CalculationRow[];
  totalPenalty: number;
  title: string;
};

export type CbrRateEntry = {
  date: string;
  rate: number;
};

export type CalculationResult = {
  settings: CalculationSettings;
  documents: DocumentResult[];
  grandTotal: number;
  remainingDebt: number;
  overpayment: number;
  ratesLoadedAt?: string;
  ratesSource: "cbr" | "cache" | "fallback";
};
