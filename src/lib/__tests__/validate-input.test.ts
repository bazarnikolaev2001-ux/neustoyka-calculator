import { describe, expect, it } from "vitest";
import { validateInput } from "@/lib/validate-input";
import type { CalculationSettings, DebtDocument, PaymentEntry } from "@/lib/types";

const baseSettings = (): CalculationSettings => ({
  mode: "gk395",
  calculationDate: "2024-06-01",
});

const doc = (overrides: Partial<DebtDocument> = {}): DebtDocument => ({
  id: "1",
  debtDate: "2024-01-15",
  documentName: "УПД №1",
  amount: 1000,
  payments: [],
  ...overrides,
});

describe("validateInput", () => {
  it("принимает корректные данные", () => {
    expect(validateInput([doc()], [], baseSettings())).toEqual([]);
  });

  it("требует реализацию с суммой > 0", () => {
    const errors = validateInput([doc({ amount: 0 })], [], baseSettings());
    expect(errors[0]).toMatch(/хотя бы одну реализацию/i);
  });

  it("не допускает дату расчёта раньше долга", () => {
    const errors = validateInput(
      [doc()],
      [],
      { ...baseSettings(), calculationDate: "2024-01-01" }
    );
    expect(errors.some((e) => e.includes("Дата расчёта"))).toBe(true);
  });

  it("проверяет процент в договорном режиме", () => {
    const errors = validateInput(
      [doc()],
      [],
      {
        mode: "contract",
        calculationDate: "2024-06-01",
        contractDailyPercent: 0,
      }
    );
    expect(errors.some((e) => e.includes("процент в день"))).toBe(true);
  });

  it("отклоняет платежи с нулевой суммой", () => {
    const payments: PaymentEntry[] = [
      { id: "p1", date: "2024-02-01", amount: 0, documentRef: "пп1" },
    ];
    const errors = validateInput([doc()], payments, baseSettings());
    expect(errors.some((e) => e.includes("сумму больше 0"))).toBe(true);
  });
});
