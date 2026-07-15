import type {
  CalculationMode,
  DebtDocument,
  DeferralDayCountMode,
  FederalDistrict,
  Gk395DayCountMode,
  PaymentEntry,
} from "@/lib/types";

export const DRAFT_STORAGE_KEY = "kapaet-draft-v1";

export type CalculatorDraft = {
  version: 1;
  mode: CalculationMode;
  calculationDate: string;
  contractDailyPercent: number;
  federalDistrict: FederalDistrict;
  useFixedRefinancingRate: boolean;
  gk395DayCountMode: Gk395DayCountMode;
  useDeferral: boolean;
  deferralDays: number;
  deferralDayCountMode: DeferralDayCountMode;
  documents: DebtDocument[];
  payments: PaymentEntry[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDraft(value: unknown): value is CalculatorDraft {
  if (!isRecord(value)) return false;
  if (value.version !== 1) return false;
  if (value.mode !== "gk395" && value.mode !== "contract") return false;
  if (typeof value.calculationDate !== "string") return false;
  if (!Array.isArray(value.documents) || !Array.isArray(value.payments)) {
    return false;
  }
  return true;
}

export function loadDraft(): CalculatorDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isDraft(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveDraft(draft: CalculatorDraft): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // quota / private mode — ignore
  }
}

export function clearDraft(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
}
