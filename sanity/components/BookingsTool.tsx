"use client";

import { AdminApp } from "../../app/admin/AdminApp";

// Studio tab that lists booking requests from Supabase. It signs in with Supabase Auth
// (the session is kept in the browser), so the owner only ever opens /studio.
export function BookingsTool() {
  return (
    <div style={{ height: "100%", overflow: "auto", background: "#faf8f4", color: "#222", fontFamily: "system-ui, sans-serif" }}>
      <AdminApp
        url={process.env.NEXT_PUBLIC_SUPABASE_URL || ""}
        publishableKey={process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ""}
      />
    </div>
  );
}
