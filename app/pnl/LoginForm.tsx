"use client";

import { useState } from "react";

export function LoginForm({ pageKey }: { pageKey: string }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/pnl/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: pageKey, username: f.get("username"), password: f.get("password") }),
    });
    if (res.ok) window.location.reload();
    else { setError(res.status === 429 ? "Too many tries. Wait a few minutes." : "Wrong username or password."); setBusy(false); }
  }

  const field = { padding: 10, font: "inherit", border: "1px solid #bbb", borderRadius: 6 } as const;
  return (
    <form onSubmit={submit} style={{ maxWidth: 320, margin: "20vh auto", display: "grid", gap: 12 }}>
      <h1 style={{ fontSize: 20, margin: 0 }}>Sign in</h1>
      <input name="username" placeholder="Username" autoComplete="username" required style={field} />
      <input name="password" type="password" placeholder="Password" autoComplete="current-password" required style={field} />
      <button disabled={busy} style={{ ...field, background: "#222", color: "#fff", cursor: "pointer" }}>Sign in</button>
      {error && <div style={{ color: "#b00020", fontSize: 14 }}>{error}</div>}
    </form>
  );
}
