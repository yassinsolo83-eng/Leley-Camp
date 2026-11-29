import { client } from "@/lib/sanity/client";
import { demoMonths, zeroMonth, type MonthInput } from "./compute";

export type PnlSettings = {
  enabled: boolean;
  secretPath?: string;
  title: string;
  currency: string;
  cabins: number;
  defaultYear?: number;
  username?: string;
  passwordHash?: string;
  sessionHours: number;
  showNetProfit: boolean;
  showMonthly: boolean;
  note?: string;
};

export type PnlYear = { year: number; months: MonthInput[]; isDemo: boolean };

const DEFAULTS: PnlSettings = {
  enabled: true, title: "Leley Camp P&L", currency: "EGP", cabins: 12,
  sessionHours: 12, showNetProfit: true, showMonthly: true,
};

// Uncached, so toggling the page off or setting a password takes effect straight away.
// Only published documents come back (this client has no token).
export async function getPnlSettings(): Promise<PnlSettings> {
  try {
    const doc = await client.fetch<Partial<PnlSettings> | null>(`*[_id == "pnlSettings"][0]`, {}, { cache: "no-store" });
    return { ...DEFAULTS, ...Object.fromEntries(Object.entries(doc ?? {}).filter(([, v]) => v !== null && v !== undefined)) } as PnlSettings;
  } catch {
    return DEFAULTS;
  }
}

export async function getPnlYears(): Promise<number[]> {
  try {
    const rows = await client.fetch<{ year: number }[]>(`*[_type == "pnlYear"]{year} | order(year desc)`, {}, { cache: "no-store" });
    return rows.map((r) => r.year).filter(Boolean);
  } catch {
    return [];
  }
}

export async function getPnlYear(year: number): Promise<PnlYear | null> {
  try {
    const doc = await client.fetch<{ year: number; months?: MonthInput[] } | null>(
      `*[_type == "pnlYear" && year == $year][0]{year, months}`, { year }, { cache: "no-store" });
    if (doc?.months?.length) {
      const byMonth = new Map(doc.months.map((m) => [m.month, m]));
      const filled = demoMonths().map((d) => ({ ...zeroMonth(d.month), ...Object.fromEntries(Object.entries(byMonth.get(d.month) ?? {}).filter(([, v]) => v !== null && v !== undefined)) }) as MonthInput);
      // Months or fields left empty in Studio count as 0, never as demo numbers.
      return { year: doc.year, months: filled, isDemo: false };
    }
  } catch {
    // fall through to demo
  }
  return { year, months: demoMonths(), isDemo: true };
}
