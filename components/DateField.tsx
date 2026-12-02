"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/sanity/types";

type Range = { from?: string; to?: string };

type Props = {
  id: string;
  value: string; // YYYY-MM-DD or ""
  min: string; // YYYY-MM-DD
  placeholder: string;
  lang: Locale;
  blockedDates?: Range[];
  prevLabel: string;
  nextLabel: string;
  align?: "start" | "end"; // which edge of the field the pop-up lines up with
  onChange: (iso: string) => void;
};

function toISO(d: Date) {
  const copy = new Date(d);
  copy.setMinutes(copy.getMinutes() - copy.getTimezoneOffset());
  return copy.toISOString().slice(0, 10);
}

function fromISO(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** A date field that opens the same month grid the availability calendar uses, instead of the
 * browser's native picker. The value stays a plain YYYY-MM-DD string. */
export default function DateField({ id, value, min, placeholder, lang, blockedDates = [], prevLabel, nextLabel, align = "start", onChange }: Props) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const minDate = useMemo(() => fromISO(min), [min]);
  const [month, setMonth] = useState(() => {
    const base = value ? fromISO(value) : minDate;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const locale = lang === "ar" ? "ar-EG" : "en-GB";
  const ranges = blockedDates.filter((r) => r.from && r.to) as { from: string; to: string }[];
  const isBlocked = (iso: string) => ranges.some((r) => iso >= r.from && iso <= r.to);

  const label = value ? fromISO(value).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }) : "";
  const monthLabel = month.toLocaleDateString(locale, { month: "long", year: "numeric" });
  const weekdayLabels = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + i).toLocaleDateString(locale, { weekday: "narrow" }));
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: month.getDay() }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const canGoBack = month.getFullYear() > minDate.getFullYear() || month.getMonth() > minDate.getMonth();

  return (
    <div className="date-field" ref={wrap}>
      <button
        type="button" id={id} className={`date-field-btn${value ? "" : " empty"}`}
        aria-haspopup="dialog" aria-expanded={open}
        onClick={() => {
          if (!open) {
            const base = value ? fromISO(value) : minDate;
            setMonth(new Date(base.getFullYear(), base.getMonth(), 1));
          }
          setOpen((o) => !o);
        }}
      >
        {label || placeholder}
      </button>
      {open && (
        <div className={`date-field-pop availability-calendar${align === "end" ? " align-end" : ""}`} role="dialog">
          <div className="availability-head">
            <button type="button" aria-label={prevLabel} disabled={!canGoBack}
              onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))}>‹</button>
            <span>{monthLabel}</span>
            <button type="button" aria-label={nextLabel}
              onClick={() => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))}>›</button>
          </div>
          <div className="availability-grid availability-weekdays">
            {weekdayLabels.map((w, i) => <span key={i}>{w}</span>)}
          </div>
          <div className="availability-grid">
            {cells.map((d, i) => {
              if (!d) return <span key={i} />;
              const iso = toISO(d);
              const disabled = iso < min;
              return (
                <button
                  type="button" key={i} disabled={disabled}
                  className={`availability-day date-day${isBlocked(iso) ? " blocked" : ""}${iso === value ? " selected" : ""}`}
                  onClick={() => { onChange(iso); setOpen(false); }}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
