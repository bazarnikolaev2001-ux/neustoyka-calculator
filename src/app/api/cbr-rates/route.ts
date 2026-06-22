import { NextRequest, NextResponse } from "next/server";
import { fetchCbrRates } from "@/lib/cbr/fetch-rates";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const from = searchParams.get("from") ?? "2013-09-17";
  const to = searchParams.get("to") ?? new Date().toISOString().slice(0, 10);

  const { rates, keyRates, source, fetchedAt } = await fetchCbrRates(from, to);

  return NextResponse.json({ rates, keyRates, source, fetchedAt });
}
