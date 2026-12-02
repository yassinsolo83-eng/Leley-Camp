"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";

type Booking = {
  id: string;
  created_at: string;
  status: "new" | "contacted" | "confirmed" | "cancelled";
  notes: string | null;
  name: string;
  phone: string;
  email: string | null;
  check_in: string;
  check_out: string;
  guests: number;
  cabin: string | null;
  plan: string | null;
  guest_type: string;
  message: string | null;
  plan_price: number | null;
  plan_currency: string | null;
  plan_unit: string | null;
  promo_code: string | null;
};

const STATUSES: Booking["status"][] = ["new", "contacted", "confirmed", "cancelled"];
const LABEL: Record<Booking["status"], string> = { new: "New", contacted: "Contacted", confirmed: "Confirmed", cancelled: "Cancelled" };

const field = { padding: 10, font: "inherit", border: "1px solid #bbb", borderRadius: 6 } as const;

export function AdminApp({ url, publishableKey }: { url: string; publishableKey: string }) {
  const supabase = useMemo(() => (url && publishableKey ? createClient(url, publishableKey) : null), [url, publishableKey]);
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<"all" | Booking["status"]>("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) { setReady(true); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  const load = useCallback(async () => {
    if (!supabase) return;
    setError("");
    const { data, error: err } = await supabase.from("inquiries").select("*").order("created_at", { ascending: false });
    if (err) setError(err.message);
    else setRows((data as Booking[]) || []);
  }, [supabase]);

  useEffect(() => { if (session) load(); }, [session, load]);

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const { error: err } = await supabase.auth.signInWithPassword({ email: String(f.get("email")), password: String(f.get("password")) });
    if (err) setError("Wrong email or password.");
    setBusy(false);
  }

  async function update(id: string, patch: Partial<Pick<Booking, "status" | "notes">>) {
    if (!supabase) return;
    setRows((r) => r.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    const { error: err } = await supabase.from("inquiries").update(patch).eq("id", id);
    if (err) { setError(err.message); load(); }
  }

  if (!ready) return null;

  if (!supabase) {
    return <div style={{ maxWidth: 420, margin: "20vh auto", padding: 16 }}>The admin is not set up yet.</div>;
  }

  if (!session) {
    return (
      <form onSubmit={signIn} style={{ maxWidth: 320, margin: "20vh auto", display: "grid", gap: 12, padding: 16 }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>Sign in</h1>
        <input name="email" type="email" placeholder="Email" autoComplete="email" required style={field} />
        <input name="password" type="password" placeholder="Password" autoComplete="current-password" required style={field} />
        <button disabled={busy} style={{ ...field, background: "#222", color: "#fff", cursor: "pointer" }}>Sign in</button>
        {error && <div style={{ color: "#b00020", fontSize: 14 }}>{error}</div>}
      </form>
    );
  }

  const shown = filter === "all" ? rows : rows.filter((b) => b.status === filter);

  return (
    <div style={{ maxWidth: 960, margin: "0 auto", padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1 style={{ fontSize: 22, margin: 0 }}>Bookings ({shown.length})</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={load} style={{ ...field, cursor: "pointer", background: "#fff" }}>Refresh</button>
          <button onClick={() => supabase.auth.signOut()} style={{ ...field, cursor: "pointer", background: "#fff" }}>Sign out</button>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, margin: "16px 0", flexWrap: "wrap" }}>
        {(["all", ...STATUSES] as const).map((s) => (
          <button key={s} onClick={() => setFilter(s)} style={{ ...field, padding: "6px 12px", cursor: "pointer", background: filter === s ? "#222" : "#fff", color: filter === s ? "#fff" : "#222" }}>
            {s === "all" ? "All" : LABEL[s]}
          </button>
        ))}
      </div>

      {error && <div style={{ color: "#b00020", margin: "8px 0" }}>{error}</div>}
      {!error && rows.length === 0 && <p>No bookings yet.</p>}

      <div style={{ display: "grid", gap: 12 }}>
        {shown.map((b) => (
          <div key={b.id} style={{ background: "#fff", border: "1px solid #ddd", borderRadius: 8, padding: 14, display: "grid", gap: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <strong>{b.name}</strong>
              <span style={{ color: "#666", fontSize: 13 }}>{new Date(b.created_at).toLocaleString("en-GB")}</span>
            </div>
            <div style={{ fontSize: 14, lineHeight: 1.6 }}>
              <div>{b.check_in} → {b.check_out} · {b.guests} guests · {b.guest_type}</div>
              <div>
                <a href={`https://wa.me/${b.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">{b.phone}</a>
                {b.email ? ` · ${b.email}` : ""}
              </div>
              {(b.cabin || b.plan) && <div>{[b.cabin, b.plan].filter(Boolean).join(" · ")}</div>}
              {b.plan_price != null && <div>{b.plan_price} {b.plan_currency} {b.plan_unit}</div>}
              {b.promo_code && <div>Promo: {b.promo_code}</div>}
              {b.message && <div style={{ whiteSpace: "pre-wrap" }}>{b.message}</div>}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              <select value={b.status} onChange={(e) => update(b.id, { status: e.target.value as Booking["status"] })} style={field}>
                {STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
              </select>
              <input
                defaultValue={b.notes || ""}
                placeholder="Internal notes"
                onBlur={(e) => { if (e.target.value !== (b.notes || "")) update(b.id, { notes: e.target.value }); }}
                style={{ ...field, flex: 1, minWidth: 200 }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
