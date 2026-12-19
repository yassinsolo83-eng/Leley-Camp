"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatNumber, whatsappLink } from "@/lib/i18n";
import { MENU_TEXT, formatPrice, formatPriceText, type MenuDigits, type MenuViewGroup, type MenuViewItem } from "@/lib/menu";
import type { Locale } from "@/lib/sanity/types";
import { CloseIcon, PencilIcon, WhatsAppIcon } from "./icons";
import SelectField from "./SelectField";

const ART = {
  pizza: { src: "/menu/pizza.webp", w: 420, h: 278 },
  fish: { src: "/menu/fish.webp", w: 420, h: 192 },
  plate: { src: "/menu/plate.webp", w: 360, h: 247 },
  glass: { src: "/menu/glass.webp", w: 176, h: 300 },
  moka: { src: "/menu/moka.webp", w: 247, h: 340 },
  cone: { src: "/menu/cone.webp", w: 102, h: 240 },
} as const;

type Line = { item: MenuViewItem; qty: number };

const GUEST_KEY = "leley-menu-guest";

export default function MenuBoard({ lang, groups, currency, whatsappNumber, digits, cabins }: { lang: Locale; groups: MenuViewGroup[]; currency: string; whatsappNumber: string; digits: MenuDigits; cabins: string[] }) {
  const t = { ...MENU_TEXT[lang], currency };
  const [cart, setCart] = useState<Record<string, number>>({});
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState("");
  // Anything the guest wants that isn't on the menu; sent in the same WhatsApp message.
  const [special, setSpecial] = useState("");
  const [guestName, setGuestName] = useState("");
  const [phone, setPhone] = useState("");
  const [cabin, setCabin] = useState("");
  const [where, setWhere] = useState<"" | "inside" | "outside">("");
  const [whereMissing, setWhereMissing] = useState(false);
  const [nameMissing, setNameMissing] = useState(false);
  const [phoneMissing, setPhoneMissing] = useState(false);
  const [cabinMissing, setCabinMissing] = useState(false);
  // The guest's details are asked once, before the menu is shown, and kept for the visit.
  const [gate, setGate] = useState(true);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(GUEST_KEY) || "null");
      if (saved?.name && saved?.phone && saved?.where && (saved.where !== "inside" || saved.cabin)) {
        setGuestName(saved.name);
        setPhone(saved.phone);
        setWhere(saved.where);
        setCabin(saved.cabin || "");
        setGate(false);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!gate) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [gate]);

  const phoneOk = phone.replace(/\D/g, "").length >= 7;
  const submitGate = () => {
    setNameMissing(guestName.trim() === "");
    setPhoneMissing(!phoneOk);
    setWhereMissing(where === "");
    const noCabin = where === "inside" && cabin.trim() === "";
    setCabinMissing(noCabin);
    if (guestName.trim() === "" || !phoneOk || where === "" || noCabin) return;
    try {
      sessionStorage.setItem(GUEST_KEY, JSON.stringify({ name: guestName.trim(), phone: phone.trim(), where, cabin: cabin.trim() }));
    } catch {}
    setGate(false);
  };
  const [active, setActive] = useState(groups[0]?.id ?? "");
  const chipsRef = useRef<HTMLDivElement>(null);
  const groupsRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const name = (i: { name: string }) => i.name;
  const byId = useMemo(() => {
    const map = new Map<string, MenuViewItem>();
    groups.forEach((g) => g.items.forEach((i) => map.set(i.id, i)));
    return map;
  }, [groups]);

  const lines: Line[] = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => ({ item: byId.get(id)!, qty }))
    .filter((l) => l.item);
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((sum, l) => sum + (l.item.price ?? 0) * l.qty, 0);
  const hasUnpriced = lines.some((l) => l.item.price === null);
  const specialText = special.trim();
  const hasRequest = count > 0 || specialText !== "";

  const change = (id: string, delta: number) =>
    setCart((c) => {
      const next = Math.max(0, (c[id] ?? 0) + delta);
      const copy = { ...c };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });

  const priceLabel = (i: MenuViewItem) => (i.priceText ? formatPriceText(i.priceText, digits) : i.price !== null ? formatPrice(i.price, digits) : "");

  // WhatsApp message in the page language, listing every item with quantity and price.
  const message = (() => {
    const rows = lines.map(({ item, qty }) => {
      const unit = item.price !== null ? `${formatNumber(item.price * qty)} ${t.currency}` : `${item.priceText ? `${item.priceText}, ` : ""}${t.priceOnRequest}`;
      return `${qty} × ${name(item)} — ${unit}`;
    });
    const totalLine = `${t.msgTotal}: ${formatNumber(total)} ${t.currency}${hasUnpriced ? ` (${t.msgPlus})` : ""}`;
    const noteLine = notes.trim() ? `\n${t.msgNotes}: ${notes.trim()}` : "";
    const specialLine = specialText ? `${t.msgSpecial}: ${specialText}` : "";
    const place = where ? `${t.msgWhere}: ${where === "inside" ? t.inside : t.outside}\n` : "";
    const who = `${place}${t.msgName}: ${guestName.trim()}\n${t.msgPhone}: ${phone.trim()}${where === "inside" && cabin.trim() ? `\n${t.msgCabin}: ${cabin.trim()}` : ""}`;
    const itemsBlock = lines.length > 0 ? `${rows.join("\n")}\n\n${totalLine}` : "";
    const body = [itemsBlock, specialLine].filter(Boolean).join("\n\n");
    return `${t.greeting}\n\n${body}${noteLine}\n\n${who}`;
  })();
  const waHref = whatsappLink(whatsappNumber, message);
  const canSend = !gate;

  // The chip bar sticks right under the site header (its height changes with the offer ticker).
  useEffect(() => {
    const top = document.querySelector<HTMLElement>(".site-top");
    if (!top) return;
    const set = () => document.documentElement.style.setProperty("--menu-top", `${top.getBoundingClientRect().height}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(top);
    return () => {
      ro.disconnect();
      document.documentElement.style.removeProperty("--menu-top");
    };
  }, []);

  // One section is shown at a time: tapping a chip shows that section's items.
  // If the guest had scrolled down, bring the section's start back up under the chip bar.
  const showGroup = (id: string) => {
    setActive(id);
    const el = groupsRef.current;
    const bar = chipsRef.current?.parentElement;
    if (!el || !bar) return;
    const barBottom = bar.getBoundingClientRect().bottom;
    if (el.getBoundingClientRect().top < barBottom) {
      window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - barBottom - 4, behavior: "smooth" });
    }
  };

  // Keep the active chip visible inside the chip bar (without scrolling the page).
  useEffect(() => {
    const bar = chipsRef.current;
    const chip = bar?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    if (!bar || !chip) return;
    bar.scrollTo({ left: chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2, behavior: "smooth" });
  }, [active]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Closing the sheet when the cart is emptied and there's no special request.
  useEffect(() => {
    if (open && !hasRequest) setOpen(false);
  }, [open, hasRequest]);

  return (
    <>
      <div className="menu-chips-wrap">
        <div className="menu-chips" ref={chipsRef} role="tablist" aria-label={t.chips}>
          {groups.map((g) => (
            <button
              key={g.id} type="button" role="tab" id={`${g.id}-tab`} data-chip={g.id}
              className={`menu-chip${active === g.id ? " active" : ""}`}
              aria-selected={active === g.id} aria-controls={g.id}
              onClick={() => showGroup(g.id)}
            >
              {g.title}
            </button>
          ))}
        </div>
      </div>

      <div className="container menu-groups" ref={groupsRef}>
        {groups.filter((g) => g.id === active).map((g) => {
          const art = g.art ? ART[g.art] : null;
          const note = g.note;
          const kicker = g.kicker;
          return (
            <section key={g.id} id={g.id} className="menu-section" role="tabpanel" aria-labelledby={`${g.id}-tab`}>
              {kicker && <h2 className="menu-kicker display">{kicker}</h2>}
              <div className={`menu-card${art ? " has-art" : ""}`}>
                <h3 id={`${g.id}-title`} className="menu-card-title">{g.title}</h3>
                {art && <Image className="menu-art" src={art.src} width={art.w} height={art.h} alt="" unoptimized />}
                {note && <p className="menu-note">{note}</p>}
                {g.items.length > 0 && (
                  <ul className="menu-list">
                    {g.items.map((item) => {
                      const qty = cart[item.id] ?? 0;
                      const itemNote = item.note;
                      return (
                        <li key={item.id} className={`menu-item${item.imageUrl ? " has-img" : ""}`}>
                          {item.imageUrl && <Image className="menu-item-img" src={item.imageUrl} alt={name(item)} width={56} height={56} />}
                          <div className="menu-item-text">
                            <span className="menu-item-name">{name(item)}</span>
                            {itemNote && <span className="menu-item-note">{itemNote}</span>}
                          </div>
                          <span className="menu-price" dir="ltr">{priceLabel(item)}</span>
                          {qty === 0 ? (
                            <button type="button" className="menu-add" onClick={() => change(item.id, 1)} aria-label={`${t.add}: ${name(item)}`}>
                              <span aria-hidden="true">+</span>
                            </button>
                          ) : (
                            <div className="menu-qty" role="group" aria-label={name(item)}>
                              <button type="button" onClick={() => change(item.id, -1)} aria-label={`${t.decrease}: ${name(item)}`}>−</button>
                              <span aria-live="polite">{qty}</span>
                              <button type="button" onClick={() => change(item.id, 1)} aria-label={`${t.increase}: ${name(item)}`}>+</button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
        <section id="menu-special" className="menu-section" aria-labelledby="menu-special-title">
          <div className="menu-card menu-special">
            <h3 id="menu-special-title" className="menu-card-title menu-special-title"><PencilIcon /> {t.specialTitle}</h3>
            <p className="menu-special-intro">{t.specialIntro}</p>
            <label className="menu-notes">
              <textarea value={special} onChange={(e) => setSpecial(e.target.value)} rows={3} maxLength={300} placeholder={t.specialHint} aria-label={t.specialTitle} />
            </label>
            <p className="menu-avail-note">{t.askNote}</p>
          </div>
        </section>
      </div>

      {hasRequest && !open && (
        <div className="menu-cartbar" role="region" aria-label={t.yourRequest}>
          <div className="menu-cartbar-info">
            {count > 0 ? (
              <>
                <strong>{t.items(count)}{specialText ? ` + ${t.specialTitle}` : ""}</strong>
                <span>{formatPrice(total, digits)} {t.currency}{hasUnpriced ? " +" : ""}</span>
              </>
            ) : (
              <strong>{t.specialTitle}</strong>
            )}
          </div>
          <button type="button" className="menu-cartbar-btn" onClick={() => setOpen(true)}>{t.review}</button>
        </div>
      )}

      {open && (
        <div className="menu-sheet-wrap" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="menu-sheet" role="dialog" aria-modal="true" aria-label={t.yourRequest}>
            <div className="menu-sheet-head">
              <h2 className="display">{t.yourRequest}</h2>
              <button ref={closeRef} type="button" className="menu-sheet-close" onClick={() => setOpen(false)} aria-label={t.close}><CloseIcon /></button>
            </div>
            {lines.length > 0 && <ul className="menu-sheet-list">
              {lines.map(({ item, qty }) => (
                <li key={item.id}>
                  <span className="menu-sheet-name">{name(item)}</span>
                  <span className="menu-sheet-price" dir="ltr">
                    {item.price !== null ? formatPrice(item.price * qty, digits) : item.priceText ? formatPriceText(item.priceText, digits) : "—"}
                  </span>
                  <div className="menu-qty" role="group" aria-label={name(item)}>
                    <button type="button" onClick={() => change(item.id, -1)} aria-label={`${t.decrease}: ${name(item)}`}>−</button>
                    <span>{qty}</span>
                    <button type="button" onClick={() => change(item.id, 1)} aria-label={`${t.increase}: ${name(item)}`}>+</button>
                  </div>
                </li>
              ))}
            </ul>}
            <div className="menu-who">
              <span>{t.orderingAs}: <strong>{guestName}</strong>{where === "inside" && cabin ? ` · ${t.msgCabin} ${cabin}` : ""}</span>
              <button type="button" onClick={() => { setOpen(false); setGate(true); }}>{t.changeDetails}</button>
            </div>
            <label className="menu-notes">
              <span>{t.specialTitle}</span>
              <textarea value={special} onChange={(e) => setSpecial(e.target.value)} rows={2} maxLength={300} placeholder={t.specialHint} />
            </label>
            <label className="menu-notes">
              <span>{t.notes}</span>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={300} placeholder={t.notesHint} />
            </label>
            {count > 0 && (
              <div className="menu-total">
                <span>{t.total}</span>
                <strong>{formatPrice(total, digits)} {t.currency}{hasUnpriced ? " +" : ""}</strong>
              </div>
            )}
            {hasUnpriced && <p className="menu-total-note">{t.totalNote}</p>}
            <p className="menu-avail-note">{t.askNote}</p>
            {waHref && (
              <a className="menu-send" href={waHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon size={18} color="#fff" /> {t.send}
              </a>
            )}
            <button type="button" className="menu-clear" onClick={() => { setCart({}); setNotes(""); setSpecial(""); setOpen(false); }}>{t.clear}</button>
          </div>
        </div>
      )}
      {gate && (
        <div className="menu-gate-wrap">
          <div className="menu-gate" role="dialog" aria-modal="true" aria-label={t.gateTitle}>
            <h2 className="display">{t.gateTitle}</h2>
            <p>{t.gateIntro}</p>
            <fieldset className="menu-where">
              <legend>{t.where}</legend>
              <div className="menu-where-opts">
                <button type="button" className="menu-where-opt" aria-pressed={where === "inside"} onClick={() => { setWhere("inside"); setWhereMissing(false); }}>{t.inside}</button>
                <button type="button" className="menu-where-opt" aria-pressed={where === "outside"} onClick={() => { setWhere("outside"); setWhereMissing(false); }}>{t.outside}</button>
              </div>
              {whereMissing && <span className="menu-error" role="alert">{t.whereRequired}</span>}
            </fieldset>
            <label className="menu-notes">
              <span>{t.yourName}</span>
              <input ref={nameRef} type="text" value={guestName} onChange={(e) => { setGuestName(e.target.value); setNameMissing(false); }} maxLength={60} autoComplete="name" aria-invalid={nameMissing} />
              {nameMissing && <span className="menu-error" role="alert">{t.nameRequired}</span>}
            </label>
            <label className="menu-notes">
              <span>{t.yourPhone}</span>
              <input type="tel" inputMode="tel" dir="ltr" value={phone} onChange={(e) => { setPhone(e.target.value); setPhoneMissing(false); }} maxLength={20} autoComplete="tel" aria-invalid={phoneMissing} />
              {phoneMissing && <span className="menu-error" role="alert">{t.phoneRequired}</span>}
            </label>
            {where === "inside" && (
              <label className="menu-notes">
                <span>{t.cabinNumber}</span>
                {cabins.length > 0 ? (
                  <SelectField
                    className="menu-select" value={cabin} invalid={cabinMissing}
                    options={[{ value: "", label: t.cabinHint }, ...cabins.map((c) => ({ value: c, label: c }))]}
                    onChange={(v) => { setCabin(v); setCabinMissing(false); }}
                  />
                ) : (
                  <input type="text" value={cabin} onChange={(e) => { setCabin(e.target.value); setCabinMissing(false); }} maxLength={20} aria-invalid={cabinMissing} />
                )}
                {cabinMissing && <span className="menu-error" role="alert">{t.cabinRequired}</span>}
              </label>
            )}
            <button type="button" className="menu-gate-btn" onClick={submitGate}>{t.gateContinue}</button>
          </div>
        </div>
      )}
    </>
  );
}
