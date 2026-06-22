import type { CbrRateEntry } from "@/lib/types";
import { buildGk395RateTimeline } from "./gk395-timeline";

export { buildGk395RateTimeline } from "./gk395-timeline";

/** Начало истории ключевой ставки ЦБ РФ */
export const CBR_HISTORY_START = "2013-09-17";

const CBR_SOAP_URL = "https://www.cbr.ru/DailyInfoWebServ/DailyInfo.asmx";

/** Fallback rates when CBR is unavailable (key decisions since 2013) */
export const FALLBACK_CBR_RATES: CbrRateEntry[] = [
  { date: "2013-09-17", rate: 5.5 },
  { date: "2014-03-03", rate: 7.0 },
  { date: "2014-04-28", rate: 7.5 },
  { date: "2014-07-28", rate: 8.0 },
  { date: "2014-11-05", rate: 9.5 },
  { date: "2014-12-12", rate: 10.5 },
  { date: "2014-12-16", rate: 17.0 },
  { date: "2015-02-02", rate: 15.0 },
  { date: "2015-03-16", rate: 14.0 },
  { date: "2015-05-05", rate: 12.5 },
  { date: "2015-06-16", rate: 11.5 },
  { date: "2015-08-03", rate: 11.0 },
  { date: "2016-06-14", rate: 10.5 },
  { date: "2016-09-19", rate: 10.0 },
  { date: "2017-03-27", rate: 9.75 },
  { date: "2017-05-02", rate: 9.25 },
  { date: "2017-06-19", rate: 9.0 },
  { date: "2017-09-18", rate: 8.5 },
  { date: "2017-10-30", rate: 8.25 },
  { date: "2017-12-18", rate: 7.75 },
  { date: "2018-02-12", rate: 7.5 },
  { date: "2018-03-26", rate: 7.25 },
  { date: "2018-09-17", rate: 7.5 },
  { date: "2018-12-17", rate: 7.75 },
  { date: "2019-06-17", rate: 7.5 },
  { date: "2019-07-29", rate: 7.25 },
  { date: "2019-09-09", rate: 7.0 },
  { date: "2019-10-28", rate: 6.5 },
  { date: "2019-12-16", rate: 6.25 },
  { date: "2020-02-10", rate: 6.0 },
  { date: "2020-04-27", rate: 5.5 },
  { date: "2020-06-22", rate: 4.5 },
  { date: "2020-07-27", rate: 4.25 },
  { date: "2021-03-22", rate: 4.5 },
  { date: "2021-04-26", rate: 5.0 },
  { date: "2021-06-14", rate: 5.5 },
  { date: "2021-07-26", rate: 6.5 },
  { date: "2021-09-13", rate: 6.75 },
  { date: "2021-10-25", rate: 7.5 },
  { date: "2021-12-20", rate: 8.5 },
  { date: "2022-02-28", rate: 9.5 },
  { date: "2022-04-11", rate: 11.0 },
  { date: "2022-05-27", rate: 11.5 },
  { date: "2022-06-14", rate: 12.0 },
  { date: "2022-07-25", rate: 8.0 },
  { date: "2022-09-19", rate: 7.5 },
  { date: "2022-11-04", rate: 8.0 },
  { date: "2022-12-19", rate: 7.5 },
  { date: "2023-07-24", rate: 8.5 },
  { date: "2023-08-15", rate: 12.0 },
  { date: "2023-09-18", rate: 13.0 },
  { date: "2023-10-30", rate: 15.0 },
  { date: "2023-12-18", rate: 16.0 },
  { date: "2024-07-29", rate: 18.0 },
  { date: "2024-09-16", rate: 19.0 },
  { date: "2024-10-28", rate: 21.0 },
  { date: "2025-06-06", rate: 20.0 },
  { date: "2025-09-15", rate: 17.0 },
  { date: "2025-12-19", rate: 16.5 },
  { date: "2025-12-30", rate: 16.0 },
  { date: "2026-06-11", rate: 14.5 },
];

let memoryCache: {
  keyRates: CbrRateEntry[];
  fetchedAt: string;
} | null = null;

function buildKeyRateSoapRequest(fromDate: string, toDate: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <KeyRateXML xmlns="http://web.cbr.ru/">
      <fromDate>${fromDate}</fromDate>
      <ToDate>${toDate}</ToDate>
    </KeyRateXML>
  </soap:Body>
</soap:Envelope>`;
}

export function parseKeyRateXml(xml: string): CbrRateEntry[] {
  const entries: CbrRateEntry[] = [];
  const rowRegex =
    /<KR[^>]*>[\s\S]*?<DT>([^<]+)<\/DT>[\s\S]*?<Rate>([^<]+)<\/Rate>[\s\S]*?<\/KR>/gi;
  let match;
  while ((match = rowRegex.exec(xml)) !== null) {
    const dateStr = match[1].trim();
    const rate = parseFloat(match[2].replace(",", "."));
    if (!isNaN(rate)) {
      const iso = dateStr.slice(0, 10);
      entries.push({ date: iso, rate });
    }
  }

  if (entries.length === 0) {
    const altRegex = /<dt[^>]*>([^<]+)<\/dt>\s*<rate[^>]*>([^<]+)<\/rate>/gi;
    while ((match = altRegex.exec(xml)) !== null) {
      const rate = parseFloat(match[2].replace(",", "."));
      if (!isNaN(rate)) {
        entries.push({ date: match[1].trim().slice(0, 10), rate });
      }
    }
  }

  return dedupeRates(entries);
}

function dedupeRates(entries: CbrRateEntry[]): CbrRateEntry[] {
  const byDate = new Map<string, number>();
  for (const e of entries) {
    byDate.set(e.date, e.rate);
  }
  return Array.from(byDate.entries())
    .map(([date, rate]) => ({ date, rate }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** ЦБ отдаёт ставку на каждый день — оставляем только даты смены */
export function collapseToChangeDates(entries: CbrRateEntry[]): CbrRateEntry[] {
  const sorted = dedupeRates(entries);
  if (sorted.length === 0) return [];

  const changes: CbrRateEntry[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].rate !== sorted[i - 1].rate) {
      changes.push(sorted[i]);
    }
  }
  return changes;
}

export async function fetchCbrRates(
  _from: string,
  to: string
): Promise<{
  rates: CbrRateEntry[];
  keyRates: CbrRateEntry[];
  source: "cbr" | "cache" | "fallback";
  fetchedAt: string;
}> {
  const now = new Date().toISOString();
  const toDate = to || now.slice(0, 10);

  if (memoryCache) {
    const cacheAge = Date.now() - new Date(memoryCache.fetchedAt).getTime();
    if (cacheAge < 24 * 60 * 60 * 1000) {
      const keyRates = filterRatesUpTo(memoryCache.keyRates, toDate);
      return {
        keyRates,
        rates: buildGk395RateTimeline(keyRates),
        source: "cache",
        fetchedAt: memoryCache.fetchedAt,
      };
    }
  }

  try {
    const xml = await fetchKeyRateSoap(CBR_HISTORY_START, toDate);
    const daily = parseKeyRateXml(xml);
    if (daily.length === 0) throw new Error("Empty CBR response");

    const keyRates = collapseToChangeDates(daily);
    memoryCache = { keyRates, fetchedAt: now };
    const filtered = filterRatesUpTo(keyRates, toDate);
    return {
      keyRates: filtered,
      rates: buildGk395RateTimeline(filtered),
      source: "cbr",
      fetchedAt: now,
    };
  } catch {
    const keyFallback = FALLBACK_CBR_RATES.filter((r) => r.date <= toDate);
    memoryCache = { keyRates: keyFallback, fetchedAt: now };
    return {
      keyRates: keyFallback,
      rates: buildGk395RateTimeline(keyFallback),
      source: "fallback",
      fetchedAt: now,
    };
  }
}

async function fetchKeyRateSoap(fromDate: string, toDate: string): Promise<string> {
  const res = await fetch(CBR_SOAP_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      SOAPAction: '"http://web.cbr.ru/KeyRateXML"',
    },
    body: buildKeyRateSoapRequest(fromDate, toDate),
    next: { revalidate: 86400 },
  });

  if (!res.ok) throw new Error(`CBR HTTP ${res.status}`);

  const xml = await res.text();
  if (xml.includes("Error on server") || xml.includes("soap:Fault")) {
    throw new Error("CBR SOAP fault");
  }

  return xml;
}

function filterRatesUpTo(rates: CbrRateEntry[], to: string): CbrRateEntry[] {
  return rates.filter((r) => r.date <= to);
}

export function getRatesForRange(
  allRates: CbrRateEntry[],
  from: string,
  to: string
): CbrRateEntry[] {
  const sorted = [...allRates].sort((a, b) => a.date.localeCompare(b.date));
  const relevant: CbrRateEntry[] = [];

  for (const rate of sorted) {
    if (rate.date <= to) relevant.push(rate);
  }

  if (relevant.length === 0 && sorted.length > 0) {
    relevant.push(sorted[0]);
  }

  return relevant;
}
