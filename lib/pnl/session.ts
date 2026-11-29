import crypto from "crypto";

// Signed cookie for the P&L page. Separate cookie and secret from the customer login.
// The cookie carries a short fingerprint of the stored password, so changing the password
// in Studio signs everybody out.
export const PNL_COOKIE = "leley_pnl";

function secret(): string {
  const s = process.env.AUTH_SESSION_SECRET; // already set for the customer login
  if (!s) throw new Error("AUTH_SESSION_SECRET is not set.");
  return s;
}

const sign = (payload: string) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url");

const fingerprint = (passwordHash: string) => crypto.createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);

export function createPnlToken(passwordHash: string, hours: number): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + hours * 3600_000, f: fingerprint(passwordHash) })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyPnlToken(token: string | undefined, passwordHash: string): boolean {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp: number; f: string };
    return Date.now() < data.exp && data.f === fingerprint(passwordHash);
  } catch {
    return false;
  }
}

export function keyMatches(given: string, stored: string | undefined): boolean {
  if (!stored || stored.length < 20) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(stored);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
