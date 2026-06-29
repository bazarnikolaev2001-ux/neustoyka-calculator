import ExcelJS from "exceljs";
import { formatDateRu, formatMoney } from "@/lib/format";
import {
  buildReportTitle,
  formatOverpaymentLine,
  formatRemainingDebtLine,
  formatTotalInterestLine,
  formatTotalLine,
} from "@/lib/report-format";
import type { CalculationResult, DocumentResult } from "@/lib/types";

const BLACK = { argb: "FF000000" };

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFE8E8E8" },
};

const PAYMENT_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFFFF9E6" },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFBFBFBF" } },
  left: { style: "thin", color: { argb: "FFBFBFBF" } },
  bottom: { style: "thin", color: { argb: "FFBFBFBF" } },
  right: { style: "thin", color: { argb: "FFBFBFBF" } },
};

function styleHeaderCell(cell: ExcelJS.Cell) {
  cell.fill = HEADER_FILL;
  cell.font = { bold: true, size: 10, color: BLACK };
  cell.border = THIN_BORDER;
  cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
}

function styleDataCell(cell: ExcelJS.Cell, align: "left" | "center" | "right" = "center") {
  cell.border = THIN_BORDER;
  cell.alignment = { horizontal: align, vertical: "middle" };
  cell.font = { size: 10, color: BLACK };
}

function styleBoldBlack(cell: ExcelJS.Cell, align: "left" | "right" = "left") {
  cell.font = { bold: true, size: 10, color: BLACK };
  cell.alignment = { horizontal: align, vertical: "middle" };
}

/** Одна шапка таблицы — перед каждой реализацией */
function writeColumnHeaders(sheet: ExcelJS.Worksheet, startRow: number): number {
  let row = startRow;

  sheet.mergeCells(`A${row}:A${row + 1}`);
  sheet.mergeCells(`B${row}:D${row}`);
  sheet.mergeCells(`E${row}:E${row + 1}`);
  sheet.mergeCells(`F${row}:F${row + 1}`);

  sheet.getCell(`A${row}`).value = "Задолженность";
  sheet.getCell(`B${row}`).value = "Период просрочки";
  sheet.getCell(`E${row}`).value = "Формула";
  sheet.getCell(`F${row}`).value = "Неустойка";

  for (const ref of [`A${row}`, `B${row}`, `E${row}`, `F${row}`]) {
    styleHeaderCell(sheet.getCell(ref));
  }

  row++;
  sheet.getCell(`B${row}`).value = "с";
  sheet.getCell(`C${row}`).value = "по";
  sheet.getCell(`D${row}`).value = "дней";
  for (const col of ["B", "C", "D"]) {
    styleHeaderCell(sheet.getCell(`${col}${row}`));
  }

  return row + 1;
}

export async function exportToExcel(result: CalculationResult): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Калькулятор неустойки";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Расчёт неустойки", {
    views: [{ showGridLines: true }],
  });

  sheet.columns = [
    { width: 14 },
    { width: 13 },
    { width: 13 },
    { width: 7 },
    { width: 32 },
    { width: 14 },
  ];

  let row = 1;

  const reportTitle = sheet.getCell(`A${row}`);
  reportTitle.value = buildReportTitle(result.settings.calculationDate);
  styleBoldBlack(reportTitle);
  row++;

  for (const docResult of result.documents) {
    row = writeDocumentBlock(sheet, docResult, row);
  }

  row = writeSummaryBlock(
    sheet,
    row,
    result.remainingDebt,
    result.overpayment,
    result.grandTotal
  );

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

/** Блок реализации: подзаголовок → шапка колонок → строки → итого */
function writeDocumentBlock(
  sheet: ExcelJS.Worksheet,
  docResult: DocumentResult,
  startRow: number
): number {
  let row = startRow;

  sheet.mergeCells(`A${row}:F${row}`);
  const titleCell = sheet.getCell(`A${row}`);
  titleCell.value = docResult.title;
  titleCell.fill = HEADER_FILL;
  styleBoldBlack(titleCell);
  row++;

  row = writeColumnHeaders(sheet, row);

  for (const dataRow of docResult.rows) {
    if (dataRow.kind === "period") {
      const a = sheet.getCell(`A${row}`);
      a.value = dataRow.debt;
      a.numFmt = "# ##0,00";
      styleDataCell(a, "right");

      sheet.getCell(`B${row}`).value = formatDateRu(dataRow.from);
      styleDataCell(sheet.getCell(`B${row}`));

      sheet.getCell(`C${row}`).value = formatDateRu(dataRow.to);
      styleDataCell(sheet.getCell(`C${row}`));

      sheet.getCell(`D${row}`).value = dataRow.days;
      styleDataCell(sheet.getCell(`D${row}`));

      sheet.getCell(`E${row}`).value = dataRow.formula;
      styleDataCell(sheet.getCell(`E${row}`), "left");

      sheet.getCell(`F${row}`).value = `${formatMoney(dataRow.penalty)} р.`;
      styleDataCell(sheet.getCell(`F${row}`), "right");
    } else {
      const a = sheet.getCell(`A${row}`);
      a.value = dataRow.debt;
      a.numFmt = "# ##0,00";
      styleDataCell(a, "right");

      sheet.getCell(`B${row}`).value = formatDateRu(dataRow.date);
      styleDataCell(sheet.getCell(`B${row}`));

      sheet.mergeCells(`C${row}:E${row}`);
      sheet.getCell(`C${row}`).value = dataRow.label;
      styleDataCell(sheet.getCell(`C${row}`), "left");
      for (const col of ["A", "B", "C", "D", "E", "F"]) {
        sheet.getCell(`${col}${row}`).fill = PAYMENT_FILL;
      }
      styleDataCell(sheet.getCell(`F${row}`));
    }
    row++;
  }

  sheet.mergeCells(`E${row}:F${row}`);
  const totalCell = sheet.getCell(`E${row}`);
  totalCell.value = formatTotalLine(docResult.totalPenalty);
  styleBoldBlack(totalCell, "right");
  row++;

  return row;
}

function writeSummaryBlock(
  sheet: ExcelJS.Worksheet,
  startRow: number,
  remainingDebt: number,
  overpayment: number,
  grandTotal: number
): number {
  let row = startRow;

  sheet.mergeCells(`E${row}:F${row}`);
  styleBoldBlack(sheet.getCell(`E${row}`), "right");
  sheet.getCell(`E${row}`).value = formatRemainingDebtLine(remainingDebt);
  row++;

  if (overpayment > 0) {
    sheet.mergeCells(`E${row}:F${row}`);
    styleBoldBlack(sheet.getCell(`E${row}`), "right");
    sheet.getCell(`E${row}`).value = formatOverpaymentLine(overpayment);
    row++;
  }

  sheet.mergeCells(`E${row}:F${row}`);
  styleBoldBlack(sheet.getCell(`E${row}`), "right");
  sheet.getCell(`E${row}`).value = formatTotalInterestLine(grandTotal);

  return row + 1;
}

export function downloadExcel(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
