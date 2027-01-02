import type { Locale } from "./sanity/types";

/**
 * Google titles and descriptions used when the page has none typed in Sanity
 * ("Google title" / "Google description" always win).
 */
const PLACE: Record<Locale, { city: string; brand: (name: string) => string }> = {
  en: { city: "Nuweiba", brand: (name) => `${name}, Nuweiba` },
  ar: { city: "نويبع", brand: (name) => `${name === "Leley Camp" ? "لي لي كامب" : name}، نويبع` },
};

/** Arabic spellings people search for. Only in the structured data, never shown on the page. */
export const ALTERNATE_NAMES = ["لي لي كامب", "ليلي كامب"];

const DESCRIPTIONS: Record<string, Record<Locale, string>> = {
  "/cabins": {
    en: "Cabins and rooms at Leley Camp in Nuweiba, South Sinai, right on the Red Sea. See every cabin and book your stay on WhatsApp.",
    ar: "كبائن وأوض لي لي كامب في نويبع، جنوب سيناء، على البحر الأحمر على طول. شوف كل كابينة واحجز إقامتك على واتساب.",
  },
  "/experiences": {
    en: "Things to do at Leley Camp in Nuweiba: snorkeling over coral reefs from the beach, yoga by the water and slow evenings on the sand.",
    ar: "هتعمل إيه في لي لي كامب بنويبع: سنوركلينج على الشعاب المرجانية من الشط، يوجا على البحر، وسهرات هادية على الرمل.",
  },
  "/gallery": {
    en: "Photos of Leley Camp in Nuweiba: the cabins, the beach and camp life between the Sinai mountains and the Red Sea.",
    ar: "صور لي لي كامب في نويبع: الكبائن والشط والحياة في الكامب بين جبال سيناء والبحر الأحمر.",
  },
  "/tour": {
    en: "Take a 360° tour of Leley Camp in Nuweiba before you arrive. Drag to look around the camp on the Red Sea, or move your phone.",
    ar: "اتمشى في لي لي كامب بنويبع بجولة 360 درجة قبل ما توصل. اسحب عشان تتفرج على الكامب على البحر الأحمر، أو حرّك موبايلك.",
  },
  "/booking": {
    en: "Prices and packages at Leley Camp in Nuweiba, South Sinai. Choose your package, send your dates and confirm your booking on WhatsApp.",
    ar: "أسعار وباقات لي لي كامب في نويبع، جنوب سيناء. اختار الباقة وابعت مواعيدك وأكد حجزك على واتساب.",
  },
  "/about": {
    en: "The story of Leley Camp, a hidden gem on the Red Sea in Nuweiba, South Sinai. Come as a guest, leave as a friend.",
    ar: "قصة لي لي كامب، جوهرة مخفية على البحر الأحمر في نويبع، جنوب سيناء. تعالى ضيف وارجع صاحب.",
  },
  "/offers": {
    en: "Current offers at Leley Camp in Nuweiba, South Sinai, on the Red Sea. Pick an offer and book it on WhatsApp.",
    ar: "عروض لي لي كامب الحالية في نويبع، جنوب سيناء، على البحر الأحمر. اختار العرض واحجزه على واتساب.",
  },
  "/terms": {
    en: "Terms and conditions of Leley Camp in Nuweiba, South Sinai: how booking requests, prices, payment, cancellations and changes work.",
    ar: "شروط وأحكام لي لي كامب في نويبع، جنوب سيناء: طلبات الحجز والأسعار والدفع والإلغاء وتعديل المواعيد.",
  },
  "/privacy": {
    en: "Privacy policy of Leley Camp in Nuweiba, South Sinai: what information we collect when you ask for a booking, how we use it and your rights.",
    ar: "سياسة الخصوصية في لي لي كامب بنويبع، جنوب سيناء: البيانات اللي بناخدها لما تطلب حجز، وبنستخدمها إزاي، وحقوقك.",
  },
};

export function seoTitle(lang: Locale, pageTitle: string, campName: string) {
  const { city, brand } = PLACE[lang];
  return `${pageTitle} | ${pageTitle.includes(city) ? campName : brand(campName)}`;
}

export function seoDescription(lang: Locale, path: string) {
  return DESCRIPTIONS[path]?.[lang];
}

const MAX_DESCRIPTION = 165;

/** A cabin's description: its name and place, its own Sanity text, then the call to book. The longest version that fits wins. */
export function cabinDescription(lang: Locale, name: string, text: string) {
  const intro = lang === "ar" ? `${name} في لي لي كامب بنويبع، جنوب سيناء، على البحر الأحمر.` : `${name} at Leley Camp in Nuweiba, South Sinai, on the Red Sea.`;
  const book = lang === "ar" ? "احجز على واتساب." : "Book on WhatsApp.";
  const details = lang === "ar" ? "شوف الصور والأيام المتاحة واحجز على واتساب." : "See photos and free dates, then book on WhatsApp.";
  const own = text
    .split("\n")
    .map((line) => line.trim().replace(/[^.!?؟]$/, "$&."))
    .filter(Boolean)
    .join(" ");
  const options = [[intro, own, details], [intro, own, book], [intro, details]].map((parts) => parts.filter(Boolean).join(" "));
  return options.find((option) => option.length <= MAX_DESCRIPTION) ?? `${intro} ${book}`;
}
