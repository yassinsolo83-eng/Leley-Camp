import { AdminApp } from "./AdminApp";

export default function AdminPage() {
  return (
    <AdminApp
      url={process.env.NEXT_PUBLIC_SUPABASE_URL || ""}
      publishableKey={process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ""}
    />
  );
}
