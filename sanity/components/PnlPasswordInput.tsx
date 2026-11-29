"use client";

import { useState } from "react";
import { set, unset, type StringInputProps } from "sanity";

// Makes the password hash right here in the browser, so the typed password is never sent
// to or stored in Sanity. Same format that lib/pnl/password.ts checks on the server.
const ITERATIONS = 210000;
const hex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer), (x) => x.toString(16).padStart(2, "0")).join("");

async function makeHash(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, key, 256);
  return `pbkdf2$${ITERATIONS}$${hex(salt)}$${hex(bits)}`;
}

export function PnlPasswordInput(props: StringInputProps) {
  const { value, onChange, readOnly } = props;
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const apply = async () => {
    if (pw.length < 8) { setMsg("Use at least 8 characters (a long passphrase is better)."); return; }
    setBusy(true);
    try {
      onChange(set(await makeHash(pw)));
      setPw("");
      setMsg("Password set. Now press Publish.");
    } finally { setBusy(false); }
  };

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <div style={{ fontSize: 13 }}>{value ? "A password is set." : "No password set (page opens with the secret link alone)."}</div>
      <input type="password" autoComplete="new-password" value={pw} disabled={readOnly} placeholder="New password"
        onChange={(e) => { setPw(e.target.value); setMsg(""); }}
        style={{ padding: 8, font: "inherit", border: "1px solid #bbb", borderRadius: 4 }} />
      <div style={{ display: "flex", gap: 8 }}>
        <button type="button" disabled={readOnly || busy || !pw} onClick={apply} style={{ padding: "6px 12px" }}>Set password</button>
        <button type="button" disabled={readOnly || !value} onClick={() => { onChange(unset()); setMsg("Password removed. Now press Publish."); }} style={{ padding: "6px 12px" }}>Remove password</button>
      </div>
      {msg && <div style={{ fontSize: 13 }}>{msg}</div>}
    </div>
  );
}
