import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bookings",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#faf8f4", color: "#222" }}>{children}</body>
    </html>
  );
}
