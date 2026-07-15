import { describe, expect, it } from "vitest";
import { allocatePayments, computeBalanceSummary } from "@/lib/payments";
import type { DebtDocument, PaymentEntry } from "@/lib/types";

const docs = (): DebtDocument[] => [
  {
    id: "d1",
    debtDate: "2024-01-01",
    documentName: "A",
    amount: 1000,
    payments: [],
  },
  {
    id: "d2",
    debtDate: "2024-02-01",
    documentName: "B",
    amount: 1000,
    payments: [],
  },
];

describe("allocatePayments", () => {
  it("распределяет FIFO и дробит один платёж на несколько реализаций", () => {
    const payments: PaymentEntry[] = [
      { id: "p1", date: "2024-03-01", amount: 1500, documentRef: "пп1" },
    ];

    const result = allocatePayments(docs(), payments);

    expect(result.allocations).toEqual([
      expect.objectContaining({
        paymentId: "p1",
        documentId: "d1",
        amount: 1000,
      }),
      expect.objectContaining({
        paymentId: "p1",
        documentId: "d2",
        amount: 500,
      }),
    ]);
    expect(result.unallocated).toHaveLength(0);
  });

  it("засчитывает предоплату в ближайшую реализацию с effectiveDate = debtDate", () => {
    const payments: PaymentEntry[] = [
      {
        id: "p2",
        date: "2023-12-01",
        amount: 200,
        documentRef: "предоплата",
      },
    ];

    const result = allocatePayments(docs(), payments);

    expect(result.allocations).toHaveLength(1);
    expect(result.allocations[0]).toMatchObject({
      paymentId: "p2",
      documentId: "d1",
      amount: 200,
      isPrepayment: true,
      effectiveDate: "2024-01-01",
      date: "2023-12-01",
    });
  });

  it("возвращает нераспределённый остаток при переплате", () => {
    const payments: PaymentEntry[] = [
      { id: "p1", date: "2024-03-01", amount: 2500, documentRef: "пп1" },
    ];

    const result = allocatePayments(docs(), payments);

    expect(result.unallocated).toEqual([
      { paymentId: "p1", amount: 500, documentRef: "пп1" },
    ]);
  });
});

describe("computeBalanceSummary", () => {
  it("считает остаток долга и переплату", () => {
    expect(
      computeBalanceSummary(docs(), [
        { id: "p1", date: "2024-03-01", amount: 1500, documentRef: "пп1" },
      ])
    ).toEqual({ remainingDebt: 500, overpayment: 0 });

    expect(
      computeBalanceSummary(docs(), [
        { id: "p1", date: "2024-03-01", amount: 2500, documentRef: "пп1" },
      ])
    ).toEqual({ remainingDebt: 0, overpayment: 500 });
  });
});
