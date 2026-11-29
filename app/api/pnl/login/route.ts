import { NextResponse } from "next/server";
import { getPnlSettings } from "@/lib/pnl/data";
import { verifyPassword } from "@/lib/pnl/password";
import { createPnlToken, keyMatches, PNL_COOKIE } from "@/lib/pnl/session";

// Best-effort limit per server instance (serverless instances don't share memory).
const attempts = new Map<string, { n: number; reset: number }>();

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const rec = attempts.get(ip);
  if (rec && now < rec.reset && rec.n >= 8) return NextResponse.json({ error: "too_many" }, { status: 429 });

  let body: { key?: string; username?: string; password?: string } = {};
  try { body = await request.json(); } catch { /* empty */ }

  const settings = await getPnlSettings();
  const gateOn = Boolean(settings.username && settings.passwordHash);
  if (!settings.enabled || !gateOn || !keyMatches(String(body.key ?? ""), settings.secretPath)) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const userOk = String(body.username ?? "").trim().toLowerCase() === String(settings.username).trim().toLowerCase();
  const passOk = verifyPassword(String(body.password ?? ""), settings.passwordHash); // always run, so timing doesn't reveal the username
  if (!userOk || !passOk) {
    attempts.set(ip, { n: (rec && now < rec.reset ? rec.n : 0) + 1, reset: rec && now < rec.reset ? rec.reset : now + 10 * 60_000 });
    return NextResponse.json({ error: "invalid" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(PNL_COOKIE, createPnlToken(settings.passwordHash!, settings.sessionHours), {
    httpOnly: true, secure: true, sameSite: "strict", path: "/pnl", maxAge: settings.sessionHours * 3600,
  });
  return res;
}
