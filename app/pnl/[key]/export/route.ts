import { cookies } from "next/headers";
import { computeMonth, totals } from "@/lib/pnl/compute";
import { getPnlSettings, getPnlYear, getPnlYears } from "@/lib/pnl/data";
import { MONTHS, PROFIT_ROWS, ROWS } from "@/lib/pnl/rows";
import { keyMatches, PNL_COOKIE, verifyPnlToken } from "@/lib/pnl/session";
import { buildXlsx, type SheetRow } from "@/lib/pnl/xlsx";

export const dynamic = "force-dynamic";

const notFound = () => new Response("Not found", { status: 404 });

// Same checks as the page: page on, secret link matches, and login if one is set.
export async function GET(request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const settings = await getPnlSettings();
  if (!settings.enabled || !keyMatches(decodeURIComponent(key), settings.secretPath)) return notFound();
  if (settings.username && settings.passwordHash) {
    const token = (await cookies()).get(PNL_COOKIE)?.value;
    if (!verifyPnlToken(token, settings.passwordHash)) return notFound();
  }

  const years = await getPnlYears();
  const wanted = Number(new URL(request.url).searchParams.get("year")) || settings.defaultYear || years[0] || new Date().getFullYear();
  const data = (await getPnlYear(wanted))!;
  const results = data.months.map((m) => computeMonth(data.year, settings.cabins, m));
  const total = totals(results);

  const rows: SheetRow[] = [
    { cells: [`${settings.title} - ${data.year}`], style: "bold" },
    { cells: [`All amounts in ${settings.currency}. ${settings.cabins} cabins.${data.isDemo ? " DEMO NUMBERS - no real figures entered yet." : ""}`], style: "normal" },
    { cells: ["", ...MONTHS, "Total"], style: "bold" },
  ];
  for (const row of ROWS.filter((r) => settings.showNetProfit || !PROFIT_ROWS.has(r.label))) {
    if (row.kind === "section") { rows.push({ cells: [row.label, ...MONTHS.map(() => null), null], style: "section" }); continue; }
    const style = row.kind === "pct" ? "pct" : row.kind === "total" || row.kind === "profit" ? "bold" : "normal";
    const values = settings.showMonthly ? results.map((r) => row.get(r)) : [];
    rows.push({ cells: [row.label, ...values, row.get(total)], style });
  }

  const file = buildXlsx(`P&L ${data.year}`, rows);
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="leley-camp-pnl-${data.year}${data.isDemo ? "-demo" : ""}.xlsx"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
