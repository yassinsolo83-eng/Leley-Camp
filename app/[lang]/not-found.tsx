"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Shown inside the site layout (header and footer stay). Next.js doesn't pass the language to this file,
// so it is read from the address.
export default function NotFound() {
  const pathname = usePathname() || "";
  const isArabic = pathname === "/ar" || pathname.startsWith("/ar/");
  return (
    <section className="not-found">
      <div className="container">
        <p className="display not-found-code">404</p>
        <p>{isArabic ? "الصفحة دي مش موجودة." : "This page doesn't exist."}</p>
        <Link className="btn btn-red" href={isArabic ? "/ar" : "/"}>{isArabic ? "ارجع للرئيسية" : "Back to home"}</Link>
      </div>
    </section>
  );
}
