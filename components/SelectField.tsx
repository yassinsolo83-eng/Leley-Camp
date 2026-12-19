"use client";

import { useEffect, useId, useRef, useState } from "react";

export type SelectOption = { value: string; label: string };

type Props = {
  id?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  invalid?: boolean;
  className?: string; // extra class on the wrapper, e.g. "menu-select" for the menu's look
};

/** A dropdown drawn in the site's own look, instead of the browser's native select list.
 * Same job as a <select>: one value out of a list, picked by tap, mouse or keyboard. */
export default function SelectField({ id, value, options, onChange, ariaLabel, invalid, className }: Props) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();

  const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const current = options.find((o) => o.value === value) ?? options[0];

  const openList = () => {
    // Open upwards when there isn't room below (inside the screen or a scrolling pop-up).
    const rect = btn.current?.getBoundingClientRect();
    if (rect) {
      let bottom = window.innerHeight;
      let top = 0;
      for (let el = wrap.current?.parentElement; el; el = el.parentElement) {
        const oy = getComputedStyle(el).overflowY;
        if (oy === "auto" || oy === "scroll" || oy === "hidden") {
          const r = el.getBoundingClientRect();
          bottom = Math.min(bottom, r.bottom);
          top = Math.max(top, r.top);
          break;
        }
      }
      const below = bottom - rect.bottom;
      const above = rect.top - top;
      setUp(below < 260 && above > below);
    }
    setActive(selectedIndex);
    setOpen(true);
  };

  const choose = (i: number) => {
    const opt = options[i];
    if (opt) onChange(opt.value);
    setOpen(false);
    btn.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    list.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // Keep the highlighted option in view while moving through a long list.
  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onButtonKey = (e: React.KeyboardEvent) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      openList();
    }
  };

  const onListKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(last, a + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setActive(0); }
    else if (e.key === "End") { e.preventDefault(); setActive(last); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setOpen(false); btn.current?.focus(); }
    else if (e.key === "Tab") { setOpen(false); }
    else if (e.key.length === 1) {
      // Type a letter or digit to jump to the first option that starts with it.
      const now = Date.now();
      const text = (now - typed.current.at < 700 ? typed.current.text : "") + e.key.toLowerCase();
      typed.current = { text, at: now };
      const hit = options.findIndex((o) => o.label.toLowerCase().replace(/^\+/, "").startsWith(text.replace(/^\+/, "")));
      if (hit >= 0) setActive(hit);
    }
  };

  return (
    <div className={`select-field${className ? ` ${className}` : ""}`} ref={wrap}>
      <button
        type="button" id={id} ref={btn}
        className={`select-btn${open ? " open" : ""}`}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined}
        aria-label={ariaLabel} aria-invalid={invalid || undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onButtonKey}
      >
        <span className="select-value">{current?.label ?? ""}</span>
        <span className="select-chevron" aria-hidden="true" />
      </button>
      {open && (
        <ul
          id={listId} ref={list} role="listbox" tabIndex={-1}
          className={`select-pop${up ? " up" : ""}`}
          aria-activedescendant={`${listId}-${active}`}
          onKeyDown={onListKey}
          // Inside a <label>, a click here would otherwise be passed on to the button and reopen the list.
          onClick={(e) => e.preventDefault()}
        >
          {options.map((o, i) => (
            <li
              key={`${i}-${o.value}`} id={`${listId}-${i}`} data-index={i}
              role="option" aria-selected={i === selectedIndex}
              className={`select-opt${i === active ? " active" : ""}${i === selectedIndex ? " selected" : ""}`}
              onPointerEnter={() => setActive(i)}
              onClick={() => choose(i)}
            >
              {o.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
