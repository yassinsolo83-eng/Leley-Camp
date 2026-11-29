import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { LoginForm } from "../LoginForm";
import { computeMonth, totals } from "@/lib/pnl/compute";
import { MONTHS, PROFIT_ROWS, ROWS, type Row } from "@/lib/pnl/rows";
import { getPnlSettings, getPnlYear, getPnlYears } from "@/lib/pnl/data";
import { keyMatches, PNL_COOKIE, verifyPnlToken } from "@/lib/pnl/session";

export const dynamic = "force-dynamic";

export default async function PnlPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ year?: string }> }) {
  const { key } = await params;
  const settings = await getPnlSettings();
  if (!settings.enabled || !keyMatches(decodeURIComponent(key), settings.secretPath)) notFound();

  if (settings.username && settings.passwordHash) {
    const token = (await cookies()).get(PNL_COOKIE)?.value;
    if (!verifyPnlToken(token, settings.passwordHash)) return <LoginForm pageKey={decodeURIComponent(key)} />;
  }

  const years = await getPnlYears();
  const wanted = Number((await searchParams).year) || settings.defaultYear || years[0] || new Date().getFullYear();
  const data = (await getPnlYear(wanted))!;
  const results = data.months.map((m) => computeMonth(data.year, settings.cabins, m));
  const total = totals(results);
  const fmt = (v: number, kind?: Row["kind"]) =>
    kind === "pct" ? `${v.toFixed(1)}%` : Math.round(v).toLocaleString("en-US");
  const rows = ROWS.filter((r) => settings.showNetProfit || !PROFIT_ROWS.has(r.label));
  const th = { padding: "6px 10px", textAlign: "right", whiteSpace: "nowrap" } as const;

  return (
    <main style={{ padding: 20 }}>
      <h1 style={{ margin: "0 0 4px" }}>{settings.title} - {data.year}</h1>
      <div style={{ fontSize: 14, marginBottom: 12 }}>
        All amounts in {settings.currency}. {settings.cabins} cabins.
        {data.isDemo && <strong style={{ color: "#b45309" }}> Demo numbers - no real figures entered yet.</strong>}
      </div>
      <p style={{ margin: "0 0 12px" }}>
        <a href={`/pnl/${key}/export?year=${data.year}`} style={{ display: "inline-block", padding: "8px 14px", background: "#222", color: "#fff", borderRadius: 6, textDecoration: "none", fontSize: 14 }}>Download Excel ({data.year})</a>
      </p>
      {years.length > 1 && (
        <div style={{ marginBottom: 12, fontSize: 14 }}>
          {years.map((y) => <a key={y} href={`?year=${y}`} style={{ marginRight: 10, fontWeight: y === data.year ? 700 : 400 }}>{y}</a>)}
        </div>
      )}
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", fontSize: 13, minWidth: 600 }}>
          <thead>
            <tr style={{ background: "#eee" }}>
              <th style={{ ...th, textAlign: "left", position: "sticky", left: 0, background: "#eee" }}></th>
              {settings.showMonthly && MONTHS.map((m) => <th key={m} style={th}>{m}</th>)}
              <th style={th}>Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const bold = row.kind === "total" || row.kind === "profit";
              if (row.kind === "section")
                return <tr key={row.label}><td colSpan={settings.showMonthly ? 14 : 2} style={{ padding: "10px 10px 4px", fontWeight: 700, background: "#f2efe8" }}>{row.label}</td></tr>;
              return (
                <tr key={row.label} style={{ fontWeight: bold ? 700 : 400, borderTop: bold ? "1px solid #999" : undefined, background: row.kind === "profit" ? "#f6fbf3" : undefined }}>
                  <td style={{ ...th, textAlign: "left", position: "sticky", left: 0, background: row.kind === "profit" ? "#f6fbf3" : "#faf8f4" }}>{row.label}</td>
                  {settings.showMonthly && results.map((r) => <td key={r.month} style={th}>{fmt(row.get(r), row.kind)}</td>)}
                  <td style={{ ...th, fontWeight: 700 }}>{fmt(row.get(total), row.kind)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {settings.note && <p style={{ fontSize: 14, whiteSpace: "pre-wrap" }}>{settings.note}</p>}
    </main>
  );
}
