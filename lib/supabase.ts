// Server-only helpers for the bookings table in Supabase.
// The secret key never leaves the server and is sent in the apikey header.
// Row Level Security has no public policies on the table, so nothing else can write to it.

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/$/, "");
const secret = process.env.SUPABASE_SECRET_KEY || "";

export const supabaseConfigured = Boolean(url && secret);

function headers(extra: Record<string, string> = {}) {
  return { apikey: secret, "Content-Type": "application/json", ...extra };
}

export type InquiryRow = {
  customer_id?: string;
  name: string;
  phone: string;
  email: string;
  check_in: string;
  check_out: string;
  guests: number;
  cabin: string;
  plan: string;
  guest_type: string;
  message: string;
  language: string;
  plan_price?: number;
  plan_currency?: string;
  plan_unit?: string;
  promo_code?: string;
  promo_discount_type?: string;
  promo_value?: number;
  promo_currency?: string;
  promo_perk_description?: string;
  promo_reason?: string;
  promo_source?: string;
};

/** Saves one booking request and returns its id. */
export async function insertInquiry(row: InquiryRow): Promise<string> {
  const res = await fetch(`${url}/rest/v1/inquiries?select=id`, {
    method: "POST",
    headers: headers({ Prefer: "return=representation" }),
    body: JSON.stringify(row),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Supabase insert failed (${res.status}): ${await res.text()}`);
  const data = (await res.json()) as { id: string }[];
  return data[0].id;
}

/** True when this customer already has a request that is not cancelled. */
export async function hasActiveInquiry(customerId: string, statuses: string[]): Promise<boolean> {
  const params = new URLSearchParams({
    select: "id",
    customer_id: `eq.${customerId}`,
    status: `in.(${statuses.join(",")})`,
    limit: "1",
  });
  const res = await fetch(`${url}/rest/v1/inquiries?${params}`, { headers: headers(), cache: "no-store" });
  if (!res.ok) throw new Error(`Supabase lookup failed (${res.status})`);
  return ((await res.json()) as unknown[]).length > 0;
}
