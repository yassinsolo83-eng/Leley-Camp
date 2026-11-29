import crypto from "crypto";

// Password format stored in Sanity: pbkdf2$<iterations>$<saltHex>$<hashHex>
// The Studio input (sanity/components/PnlPasswordInput.tsx) creates it in the browser, so the
// plain password is never saved anywhere. Because the dataset can be public, use a long passphrase.
export const PBKDF2_ITERATIONS = 210000;

export function verifyPassword(password: string, stored: string | undefined | null): boolean {
  if (!stored) return false;
  const [scheme, iter, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2" || !iter || !salt || !hash) return false;
  const iterations = Number(iter);
  if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000) return false;
  const derived = crypto.pbkdf2Sync(password, Buffer.from(salt, "hex"), iterations, 32, "sha256");
  const expected = Buffer.from(hash, "hex");
  return expected.length === derived.length && crypto.timingSafeEqual(derived, expected);
}
