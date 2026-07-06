import { NextResponse } from "next/server";
import { exportToExcel } from "@/lib/excel-export";
import type { CalculationResult } from "@/lib/types";

export async function POST(request: Request) {
  const result = (await request.json()) as CalculationResult;
  const blob = await exportToExcel(result);
  const buffer = Buffer.from(await blob.arrayBuffer());

  return new NextResponse(buffer, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="kapaet.xlsx"',
    },
  });
}
