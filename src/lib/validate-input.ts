import type {
  CalculationSettings,
  DebtDocument,
  PaymentEntry,
} from "@/lib/types";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const t = Date.parse(value);
  return !Number.isNaN(t);
}

export function validateInput(
  documents: DebtDocument[],
  payments: PaymentEntry[],
  settings: CalculationSettings
): string[] {
  const errors: string[] = [];

  const validDocs = documents.filter(
    (d) =>
      d.amount > 0 &&
      isValidIsoDate(d.debtDate) &&
      d.documentName.trim().length > 0
  );

  if (validDocs.length === 0) {
    errors.push(
      "Добавьте хотя бы одну реализацию с датой, названием и суммой больше 0."
    );
  }

  for (const doc of documents) {
    if (doc.amount < 0) {
      errors.push(`Сумма реализации «${doc.documentName || "без названия"}» не может быть отрицательной.`);
    }
    if (doc.amount > 0 && !isValidIsoDate(doc.debtDate)) {
      errors.push(
        `У реализации «${doc.documentName || "без названия"}» некорректная дата.`
      );
    }
  }

  if (validDocs.length > 0 && isValidIsoDate(settings.calculationDate)) {
    const minDebtDate = validDocs.reduce(
      (min, d) => (d.debtDate < min ? d.debtDate : min),
      validDocs[0].debtDate
    );
    if (settings.calculationDate < minDebtDate) {
      errors.push(
        "Дата расчёта не может быть раньше даты самой ранней реализации."
      );
    }
  } else if (!isValidIsoDate(settings.calculationDate)) {
    errors.push("Укажите корректную дату расчёта.");
  }

  if (settings.mode === "contract") {
    const pct = settings.contractDailyPercent ?? 0;
    if (!(pct > 0)) {
      errors.push("В режиме «По договору» процент в день должен быть больше 0.");
    }
  }

  if (settings.useDeferral) {
    const days = settings.deferralDays ?? 0;
    if (!Number.isFinite(days) || days < 0) {
      errors.push("Количество дней отсрочки не может быть отрицательным.");
    }
  }

  for (const payment of payments) {
    if (!(payment.amount > 0)) {
      errors.push(
        `Платёж «${payment.documentRef || "без названия"}» должен иметь сумму больше 0.`
      );
    }
    if (!isValidIsoDate(payment.date)) {
      errors.push(
        `У платежа «${payment.documentRef || "без названия"}» некорректная дата.`
      );
    }
  }

  return errors;
}
