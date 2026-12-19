"use client";

import { useEffect, useState } from "react";
import { formatNumber, whatsappLink, type Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/sanity/types";
import { COUNTRIES, DEFAULT_COUNTRY, splitPhone } from "@/lib/countries";
import SelectField from "./SelectField";
import { guestStatusLabel } from "@/lib/booking";
import { CHOOSE_PLAN_EVENT } from "./PricePlans";
import { WhatsAppIcon } from "./icons";
import AvailabilityCalendar from "./AvailabilityCalendar";
import DateField from "./DateField";

const countryOptions = COUNTRIES.map((c) => ({ value: c.dial, label: `${c.dial} ${c.name}` }));

type BlockedRange = { from?: string; to?: string };
type Option = { value: string; label: string; slug?: string; priceEgyptian?: number; priceForeigner?: number; currency?: string; unit?: string; guestsIncluded?: number; blockedDates?: BlockedRange[] };

// An offer from the Offers page: "Book this offer" links arrive as /booking?offer=<id>#reserve.
export type OfferOption = {
  id: string; title: string; titleEn: string; plan: string; checkIn: string; checkOut: string; dates: string;
  priceEgyptian?: number; priceForeigner?: number; currency?: string; unit?: string;
};

type Props = {
  cabins: Option[];
  plans: Option[];
  offers?: OfferOption[];
  whatsappNumber?: string;
  lang: Locale;
  dict: Dictionary;
  showPrices?: boolean;
};

type GuestType = "egyptian" | "foreigner";

type Fields = {
  name: string; phone: string; phoneCountry: string; checkIn: string; checkOut: string;
  guests: string; cabin: string; plan: string; guestType: GuestType; message: string; company: string; promoCode: string;
};

type PromoResult = { discountType: string; value: number | null; currency: string | null; perkDescription: string | null };

type ActiveBooking = {
  status: string; checkIn: string; checkOut: string; guests: number;
  plan?: string; cabin?: string; planPrice?: number; planCurrency?: string; planUnit?: string;
};

type Auth =
  | { state: "checking" }
  | { state: "out" }
  | { state: "in"; email: string; name: string; phone: string; activeBooking: ActiveBooking | null };

const EMPTY: Fields = {
  name: "", phone: "", phoneCountry: DEFAULT_COUNTRY, checkIn: "", checkOut: "",
  guests: "2", cabin: "", plan: "", guestType: "egyptian", message: "", company: "", promoCode: "",
};
const REQUIRED: (keyof Fields)[] = ["name", "phone", "checkIn", "checkOut", "guests"];

// The country code is explicit (picked, never guessed from the digits), so this
// always comes out as one clean, unambiguous international number — no local "0"
// trunk prefix left over from habit, no heuristics needed to match it up later.
function fullPhone(f: Fields) {
  return `${f.phoneCountry}${f.phone.replace(/^0+/, "")}`;
}

// Whether the [checkIn, checkOut) stay overlaps any blocked range (inclusive of its last day) on the selected cabin.
function overlapsBlocked(checkIn: string, checkOut: string, blocked?: BlockedRange[]) {
  return (blocked || []).some((r) => r.from && r.to && checkIn <= r.to && checkOut > r.from);
}

function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

const DEFAULT_WHATSAPP = "201274057142";

export default function ReserveForm({ cabins, plans, offers = [], whatsappNumber: whatsappFromCms, lang, dict, showPrices = true }: Props) {
  const whatsappNumber = whatsappFromCms || DEFAULT_WHATSAPP;
  const [auth, setAuth] = useState<Auth>({ state: "checking" });
  const [loginEmail, setLoginEmail] = useState("");
  const [loginStatus, setLoginStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [loginNotice, setLoginNotice] = useState("");
  // A visible way out for anyone who'd rather not sign in (or whose sign-in email
  // isn't arriving) — same form, sent straight to WhatsApp instead of needing an
  // account. See app/api/inquiry/route.ts for how this is saved differently.
  const [guestMode, setGuestMode] = useState(true);

  const [fields, setFields] = useState<Fields>(EMPTY);
  const [invalid, setInvalid] = useState<(keyof Fields)[]>([]);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const [sentSummary, setSentSummary] = useState("");
  const [promoStatus, setPromoStatus] = useState<"idle" | "checking" | "valid" | "invalid">("idle");
  const [promoResult, setPromoResult] = useState<PromoResult | null>(null);
  const [planJustChosen, setPlanJustChosen] = useState(false);
  const [offerId, setOfferId] = useState("");

  // Who (if anyone) is signed in, and whether they already have a request in flight —
  // booking requires signing in first, and only one active request per customer.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (!data?.loggedIn) {
          setAuth({ state: "out" });
          if (params.get("login") === "expired") setLoginNotice(dict.formLoginExpired);
          if (params.get("login") === "error") setLoginNotice(dict.formLoginError);
          return;
        }
        setAuth({ state: "in", email: data.email, name: data.name || "", phone: data.phone || "", activeBooking: data.activeBooking || null });
        if (data.name || data.phone) {
          const { dial, local } = data.phone ? splitPhone(data.phone) : { dial: DEFAULT_COUNTRY, local: "" };
          setFields((f) => ({ ...f, name: data.name || f.name, phoneCountry: dial, phone: local || f.phone }));
        }
      })
      .catch(() => setAuth({ state: "out" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendLoginLink(e: React.FormEvent) {
    e.preventDefault();
    if (!loginEmail.trim()) return;
    setLoginStatus("sending");
    try {
      const res = await fetch("/api/auth/request-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), lang }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setLoginStatus("sent");
    } catch {
      setLoginStatus("error");
    }
  }

  async function signOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setAuth({ state: "out" });
      setFields(EMPTY);
    }
  }

  // Checks the promo code against /api/promo a moment after the guest stops typing.
  // The reason/source behind the discount are never sent to the browser — only the
  // discount itself (see app/api/promo/route.ts).
  useEffect(() => {
    const code = fields.promoCode.trim();
    if (!code) {
      setPromoStatus("idle");
      setPromoResult(null);
      return;
    }
    setPromoStatus("checking");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/promo?code=${encodeURIComponent(code)}`, { signal: controller.signal });
        const data = await res.json();
        if (data?.valid) {
          setPromoResult({ discountType: data.discountType, value: data.value, currency: data.currency, perkDescription: data.perkDescription });
          setPromoStatus("valid");
        } else {
          setPromoResult(null);
          setPromoStatus("invalid");
        }
      } catch {
        if (!controller.signal.aborted) {
          setPromoResult(null);
          setPromoStatus("invalid");
        }
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fields.promoCode]);

  // Sets the plan and, if that plan has a fixed headcount (Double → 2, Triple → 3),
  // fills Guests to match — used by both the "Choose this" buttons and the dropdown
  // below, so the two stay consistent. The guest can still type a different number
  // afterwards; this only sets the starting value at the moment of choosing.
  function applyPlan(value: string) {
    setFields((f) => {
      const match = plans.find((p) => p.value === value);
      const guests = match?.guestsIncluded ? String(match.guestsIncluded) : f.guests;
      return { ...f, plan: value, guests };
    });
    setInvalid((list) => list.filter((k) => k !== "plan" && k !== "guests"));
  }

  // A "Choose this" button in the prices section pre-selects the package here.
  useEffect(() => {
    const onChoose = (e: Event) => {
      applyPlan(String((e as CustomEvent).detail || ""));
      setPlanJustChosen(true);
    };
    window.addEventListener(CHOOSE_PLAN_EVENT, onChoose);
    return () => window.removeEventListener(CHOOSE_PLAN_EVENT, onChoose);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans]);

  // The pulse is a one-off cue for the moment of choosing — switch it off shortly after
  // so it doesn't linger or replay if the component re-renders for another reason.
  useEffect(() => {
    if (!planJustChosen) return;
    const t = setTimeout(() => setPlanJustChosen(false), 1300);
    return () => clearTimeout(t);
  }, [planJustChosen]);

  // "Book this offer" fills in the offer's package and dates.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("offer");
    const match = id && offers.find((o) => o.id === id);
    if (!match) return;
    applyPlan(match.plan);
    // An offer that already started can only be booked from today.
    setFields((f) => ({ ...f, checkIn: match.checkIn < today() ? today() : match.checkIn, checkOut: match.checkOut }));
    setOfferId(match.id);
    setPlanJustChosen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offers]);

  // "Book this cabin" links arrive as /booking?cabin=<slug>#reserve.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("cabin");
    const match = slug && cabins.find((c) => c.slug === slug);
    if (match) setFields((f) => ({ ...f, cabin: match.value }));
  }, [cabins]);

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFields((f) => ({ ...f, [key]: e.target.value }));
    setInvalid((list) => list.filter((k) => k !== key));
  };

  function promoText(r: PromoResult) {
    if (r.discountType === "percentage" && r.value) return `${dict.formPromoApplied} — ${r.value}%`;
    if (r.discountType === "fixed" && r.value) return `${dict.formPromoApplied} — ${r.value} ${r.currency || ""}`.trim();
    if (r.discountType === "perk" && r.perkDescription) return `${dict.formPromoApplied} — ${r.perkDescription}`;
    return dict.formPromoApplied;
  }

  const selectedPlan = plans.find((p) => p.value === fields.plan);
  // The offer stays applied only while its package is the one selected.
  const pickedOffer = offers.find((o) => o.id === offerId);
  const activeOffer = pickedOffer && pickedOffer.plan === fields.plan ? pickedOffer : undefined;
  const priced = activeOffer || selectedPlan;
  const selectedPlanPrice = priced
    ? (fields.guestType === "foreigner" ? priced.priceForeigner ?? priced.priceEgyptian : priced.priceEgyptian)
    : undefined;
  const planForRecord = (f: Fields) => (activeOffer && f.plan ? `${f.plan} — Offer: ${activeOffer.titleEn}` : f.plan);

  function summary(f: Fields) {
    const label = (list: Option[], value: string) => list.find((o) => o.value === value)?.label || value;
    return [
      `${dict.formName}: ${f.name}`,
      `${dict.formPhone}: ${fullPhone(f)}`,
      `${dict.formCheckIn}: ${f.checkIn}`,
      `${dict.formCheckOut}: ${f.checkOut}`,
      `${dict.formGuests}: ${f.guests}`,
      f.cabin && `${dict.formCabin}: ${label(cabins, f.cabin)}`,
      f.plan && `${dict.formPlan}: ${label(plans, f.plan)}`,
      activeOffer && f.plan && `${dict.offerBadge}: ${activeOffer.title}`,
      `${dict.formGuestType}: ${f.guestType === "foreigner" ? dict.guestForeigner : dict.guestEgyptian}`,
      f.promoCode && `${dict.formPromoCode}: ${f.promoCode}`,
      f.message && f.message,
    ].filter(Boolean).join("\n");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const missing = REQUIRED.filter((k) => !fields[k].trim());
    if (missing.length) {
      setInvalid(missing);
      setStatus("error");
      setError(dict.formMissing);
      return;
    }
    if (fields.checkOut <= fields.checkIn) {
      setInvalid(["checkOut"]);
      setStatus("error");
      setError(dict.formDates);
      return;
    }
    const pickedCabin = cabins.find((c) => c.value === fields.cabin);
    if (overlapsBlocked(fields.checkIn, fields.checkOut, pickedCabin?.blockedDates)) {
      setInvalid(["checkIn", "checkOut"]);
      setStatus("error");
      setError(dict.formUnavailable);
      return;
    }

    setStatus("sending");
    setError("");
    // Opened right now, inside the click, because browsers block a window opened after
    // an await. It is pointed at WhatsApp once the request is saved (or closed if not).
    const waTab = window.open("", "_blank");
    const closeTab = () => { try { waTab?.close(); } catch {} };
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...fields,
          phone: fullPhone(fields),
          plan: planForRecord(fields),
          planPrice: selectedPlanPrice,
          planCurrency: priced?.currency,
          planUnit: priced?.unit,
          language: lang,
        }),
      });
      if (res.status === 401) {
        closeTab();
        setAuth({ state: "out" });
        setStatus("idle");
        setLoginNotice(dict.formLoginExpired);
        return;
      }
      if (res.status === 409) {
        closeTab();
        setStatus("idle");
        fetch("/api/auth/me").then((r) => r.json()).then((data) => {
          if (data?.loggedIn) setAuth({ state: "in", email: data.email, name: data.name || "", phone: data.phone || "", activeBooking: data.activeBooking || null });
        });
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const finishedSummary = summary(fields);
      setSentSummary(finishedSummary);
      setStatus("sent");
      setFields((f) => ({ ...EMPTY, phoneCountry: f.phoneCountry }));
      setOfferId("");
      // Every saved request also goes straight to WhatsApp with the same details. If the
      // browser refused the tab, the button under the success message does the same.
      const waLink = whatsappLink(whatsappNumber, finishedSummary);
      if (waTab && waLink) waTab.location.href = waLink;
      else closeTab();
    } catch {
      closeTab();
      setStatus("error");
      setError(dict.formError);
    }
  }

  const cls = (key: keyof Fields, full = false) => `field${full ? " full" : ""}${invalid.includes(key) ? " invalid" : ""}`;
  const wa = sentSummary ? whatsappLink(whatsappNumber, sentSummary) : "";
  const clearPlan = () => {
    setFields((f) => ({ ...f, plan: "" }));
    setOfferId("");
    setPlanJustChosen(false);
  };

  if (auth.state === "checking") return null;

  // Saved, but the request only counts once the guest sends the message on WhatsApp,
  // so the form is replaced by that single step.
  if (status === "sent" && wa) {
    return (
      <div className="reserve-form">
        <p className="form-note success" role="status">{dict.formSuccess}</p>
        <div className="form-actions">
          <a className="btn btn-red form-submit" href={wa} target="_blank" rel="noopener noreferrer">
            <WhatsAppIcon size={18} color="#fff" /> {dict.formAlsoWhatsapp}
          </a>
        </div>
      </div>
    );
  }

  // Not signed in and hasn't asked for the WhatsApp fallback: all the form asks for
  // is an email to send a sign-in link to.
  if (auth.state === "out" && !guestMode) {
    return (
      <form className="reserve-form" onSubmit={sendLoginLink} noValidate>
        <div className="field full">
          <label htmlFor="r-login-email">{dict.formSignInHeading}</label>
          <p className="field-hint">{dict.formSignInBody}</p>
          <input
            id="r-login-email" type="email" dir="ltr" autoComplete="email" required
            value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} maxLength={150}
          />
        </div>
        {loginNotice && loginStatus === "idle" && <p className="form-note error" role="alert">{loginNotice}</p>}
        {loginStatus === "sent" && <p className="form-note success" role="status">{dict.formSignInSent}</p>}
        {loginStatus === "error" && <p className="form-note error" role="alert">{dict.formSignInError}</p>}
        <div className="form-actions">
          <button className="btn btn-red form-submit" type="submit" disabled={loginStatus === "sending" || loginStatus === "sent"}>
            {loginStatus === "sending" ? dict.formSignInSending : dict.formSignInSubmit}
          </button>
        </div>
        <p className="field-hint">
          <button type="button" className="form-link" onClick={() => setGuestMode(true)}>{dict.formGuestPrompt}</button>
        </p>
      </form>
    );
  }

  const active = auth.state === "in" ? auth.activeBooking : null;

  return (
    <form className="reserve-form" onSubmit={submit} noValidate>
      {auth.state === "in" && (
        <p className="form-note welcome signed-in-as">
          {dict.formSignedInAs} {auth.email}
          {" · "}
          <button type="button" className="plan-confirm-clear" onClick={signOut}>{dict.formSignOut}</button>
        </p>
      )}
      {false && auth.state === "out" && (
        <p className="field-hint">
          <button type="button" className="form-link" onClick={() => setGuestMode(false)}>{dict.formGuestBack}</button>
        </p>
      )}

      {active ? (
        <div className="plan-confirm">
          <div>
            <p className="plan-confirm-label">{dict.formActiveHeading}</p>
            <p className="plan-confirm-name">
              {active.checkIn} → {active.checkOut} · {active.guests} {dict.formGuests.toLowerCase()}
            </p>
            {active.plan && <p className="plan-confirm-price">{active.plan}</p>}
            <p className="field-hint ok">{dict.formActiveStatus}: {guestStatusLabel(active.status, lang)}</p>
          </div>
          {whatsappNumber && (
            <a
              className="btn btn-red form-submit" href={whatsappLink(whatsappNumber, summary({ ...fields, checkIn: active.checkIn, checkOut: active.checkOut, guests: String(active.guests) }))}
              target="_blank" rel="noopener noreferrer"
            >
              <WhatsAppIcon size={15} color="#fff" /> {dict.formActiveChange}
            </a>
          )}
        </div>
      ) : (
        <>
          {selectedPlan && (
            <div className={`plan-confirm${planJustChosen ? " pulse" : ""}`}>
              <div>
                <p className="plan-confirm-label">{activeOffer ? dict.offerSelected : dict.formPlanSelected}</p>
                <p className="plan-confirm-name">{activeOffer ? `${activeOffer.title} · ${selectedPlan.label}` : selectedPlan.label}</p>
                {activeOffer?.dates && <p className="plan-confirm-price">{activeOffer.dates}</p>}
                {showPrices && !!selectedPlanPrice && (
                  <p className="plan-confirm-price">
                    {formatNumber(selectedPlanPrice)} {priced?.currency} {priced?.unit}
                  </p>
                )}
              </div>
              <button type="button" className="plan-confirm-clear" onClick={clearPlan}>
                {dict.formPlanClear}
              </button>
            </div>
          )}
          <div className={cls("name", true)}>
            <label htmlFor="r-name">{dict.formName}</label>
            <input id="r-name" autoComplete="name" value={fields.name} onChange={set("name")} required maxLength={100} />
          </div>
          <div className={cls("phone")}>
            <label htmlFor="r-phone">{dict.formPhone}</label>
            <div className="phone-field" dir="ltr">
              <SelectField
                className="phone-select" ariaLabel={dict.formPhoneCountry} value={fields.phoneCountry}
                options={countryOptions}
                onChange={(v) => setFields((f) => ({ ...f, phoneCountry: v }))}
              />
              <input id="r-phone" type="tel" dir="ltr" autoComplete="tel" inputMode="numeric" value={fields.phone} onChange={set("phone")} required maxLength={14} />
            </div>
          </div>
          <div className={cls("checkIn")}>
            <label htmlFor="r-in">{dict.formCheckIn}</label>
            <DateField
              id="r-in" align="end" value={fields.checkIn} min={today()} placeholder={dict.formCheckIn} lang={lang}
              blockedDates={cabins.find((c) => c.value === fields.cabin)?.blockedDates}
              prevLabel={dict.availabilityPrevMonth} nextLabel={dict.availabilityNextMonth}
              onChange={(iso) => { setFields((f) => ({ ...f, checkIn: iso, checkOut: f.checkOut && f.checkOut <= iso ? "" : f.checkOut })); setInvalid((l) => l.filter((k) => k !== "checkIn")); }}
            />
          </div>
          <div className={cls("checkOut")}>
            <label htmlFor="r-out">{dict.formCheckOut}</label>
            <DateField
              id="r-out" value={fields.checkOut} min={fields.checkIn || today()} placeholder={dict.formCheckOut} lang={lang}
              blockedDates={cabins.find((c) => c.value === fields.cabin)?.blockedDates}
              prevLabel={dict.availabilityPrevMonth} nextLabel={dict.availabilityNextMonth}
              onChange={(iso) => { setFields((f) => ({ ...f, checkOut: iso })); setInvalid((l) => l.filter((k) => k !== "checkOut")); }}
            />
          </div>
          <div className={cls("guests")}>
            <label htmlFor="r-guests">{dict.formGuests}</label>
            <input
              id="r-guests" type="number" inputMode="numeric" min={1} max={50}
              value={fields.guests} onChange={set("guests")} required
              disabled={!!selectedPlan?.guestsIncluded}
            />
            {!!selectedPlan?.guestsIncluded && <span className="field-hint checking">{dict.formGuestsFixed}</span>}
          </div>
          {cabins.length > 0 && (
            <div className={cls("cabin")}>
              <label htmlFor="r-cabin">{dict.formCabin}</label>
              <SelectField
                id="r-cabin" value={fields.cabin}
                options={[{ value: "", label: dict.formAnyCabin }, ...cabins.map((c) => ({ value: c.value, label: c.label }))]}
                onChange={(v) => { setFields((f) => ({ ...f, cabin: v })); setInvalid((list) => list.filter((k) => k !== "cabin")); }}
              />
            </div>
          )}
          {fields.cabin && (
            <div className="field full">
              <label>{dict.availabilityTitle}</label>
              <AvailabilityCalendar
                blockedDates={cabins.find((c) => c.value === fields.cabin)?.blockedDates || []}
                lang={lang}
                dict={dict}
              />
              {fields.checkIn && fields.checkOut && fields.checkOut > fields.checkIn && (
                overlapsBlocked(fields.checkIn, fields.checkOut, cabins.find((c) => c.value === fields.cabin)?.blockedDates)
                  ? <p className="field-hint bad">{dict.formUnavailable}</p>
                  : <p className="field-hint ok">{dict.formAvailable}</p>
              )}
            </div>
          )}
          {plans.length > 0 && (
            <div className={cls("plan", true)}>
              <label htmlFor="r-plan">{dict.formPlan}</label>
              <SelectField
                id="r-plan" value={fields.plan}
                options={[{ value: "", label: dict.formNoPlan }, ...plans.map((p) => ({ value: p.value, label: p.label }))]}
                onChange={applyPlan}
              />
            </div>
          )}
          <div className={cls("guestType", true)}>
            <label htmlFor="r-guest-type">{dict.formGuestType}</label>
            <SelectField
              id="r-guest-type" value={fields.guestType}
              options={[{ value: "egyptian", label: dict.guestEgyptian }, { value: "foreigner", label: dict.guestForeigner }]}
              onChange={(v) => setFields((f) => ({ ...f, guestType: v as GuestType }))}
            />
          </div>
          <div className={cls("promoCode", true)}>
            <label htmlFor="r-promo">{dict.formPromoCode}</label>
            <input id="r-promo" dir="ltr" autoComplete="off" value={fields.promoCode} onChange={set("promoCode")} maxLength={40} />
            {promoStatus === "checking" && <span className="field-hint checking">{dict.formPromoChecking}</span>}
            {promoStatus === "valid" && promoResult && <span className="field-hint ok">{promoText(promoResult)}</span>}
            {promoStatus === "invalid" && <span className="field-hint bad">{dict.formPromoInvalid}</span>}
          </div>

          <div className={cls("message", true)}>
            <label htmlFor="r-message">{dict.formMessage}</label>
            <textarea id="r-message" value={fields.message} onChange={set("message")} maxLength={1500} />
          </div>

          {/* Left empty by people; bots fill it in. */}
          <div className="hp-field" aria-hidden="true">
            <label htmlFor="r-company">Company</label>
            <input id="r-company" tabIndex={-1} autoComplete="off" value={fields.company} onChange={set("company")} />
          </div>

          {status === "error" && error && <p className="form-note error" role="alert">{error}</p>}

          <div className="form-actions">
            <button className="btn btn-red form-submit" type="submit" disabled={status === "sending"}>
              {status === "sending" ? dict.formSending : dict.formSubmit}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
