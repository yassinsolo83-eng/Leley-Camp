import crypto from "crypto";

// Signed cookie for the P&L page. Separate cookie and secret from the customer login.
// The cookie carries a short fingerprint of the stored password, so changing the password
// in Studio signs everybody out.
export const PNL_COOKIE = "leley_pnl";

function secret(): string {
  const s = process.env.PNL_SESSION_SECRET || process.env.AUTH_SESSION_SECRET;
  if (!s) throw new Error("PNL_SESSION_SECRET is not set - add it in the project's environment variables.");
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

export function keyMatches(given: string): boolean {
  const key = process.env.PNL_PATH;
  if (!key) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(key);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
