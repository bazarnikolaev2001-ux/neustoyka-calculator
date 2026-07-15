import { describe, expect, it } from "vitest";
import {
  smartParsePayments,
  smartParseRealizations,
} from "@/lib/paste-parser";

describe("smartParseRealizations", () => {
  it("парсит tab-разделённую таблицу", () => {
    const text = [
      "15.01.2024\tУПД №1\t100000",
      "20.02.2024\tУПД №2\t50 000,50",
    ].join("\n");

    const result = smartParseRealizations(text);

    expect(result.errors).toHaveLength(0);
    expect(result.documents).toHaveLength(2);
    expect(result.documents[0]).toMatchObject({
      debtDate: "2024-01-15",
      documentName: "УПД №1",
      amount: 100000,
    });
    expect(result.documents[1]).toMatchObject({
      debtDate: "2024-02-20",
      documentName: "УПД №2",
      amount: 50000.5,
    });
  });

  it("парсит таблицу с разделителем ;", () => {
    const text = "01.03.2024;Счёт №3;12345.67";
    const result = smartParseRealizations(text);

    expect(result.documents).toHaveLength(1);
    expect(result.documents[0]).toMatchObject({
      debtDate: "2024-03-01",
      documentName: "Счёт №3",
      amount: 12345.67,
    });
  });
});

describe("smartParsePayments", () => {
  it("парсит платежи из tab-таблицы", () => {
    const text = "10.01.2024\tпп 15\t25000";
    const result = smartParsePayments(text);

    expect(result.errors).toHaveLength(0);
    expect(result.payments).toHaveLength(1);
    expect(result.payments[0]).toMatchObject({
      date: "2024-01-10",
      amount: 25000,
    });
    expect(result.payments[0].documentRef.length).toBeGreaterThan(0);
  });
});
