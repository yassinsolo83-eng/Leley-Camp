// Egyptian Arabic fallback for the FAQ list.
// It is used only when a FAQ document in Sanity has no Arabic text yet.
// As soon as someone types Arabic in the Studio for a question or an answer, the Studio text wins.
// Entries are matched by the English question (case and punctuation are ignored).

export const FAQ_TITLE_AR = "الأسئلة الشائعة";

type ArabicFaq = { q: string; a: string };

export function normalizeFaqKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const ENTRIES: Record<string, ArabicFaq> = {
  "How do I book?": {
    q: "إزاي أحجز؟",
    a: "الحجز بيتم على واتساب، وبتبدأ من صفحة الأسعار والحجز.",
  },
  "How can I pay?": {
    q: "أدفع إزاي؟",
    a: "تقدر تدفع بإنستاباي أو فودافون كاش أو كاش.",
  },
  "What is the cancellation policy?": {
    q: "إيه سياسة الإلغاء؟",
    a: "لو لغيت قبل الميعاد بأسبوع بتسترد فلوسك كاملة. ولو لغيت قبل الإقامة بـ3 أيام أو أقل مفيش استرداد.",
  },
  "What are the check-in and check-out times?": {
    q: "مواعيد الدخول والخروج إيه؟",
    a: "الدخول الساعة 12 الضهر، والخروج الساعة 11 الصبح.",
  },
  "How do I get to Leley Camp?": {
    q: "أوصل ليلي كامب إزاي؟",
    a: "فيه مواصلات من القاهرة ومن دهب. ومن شرم الشيخ بنوفرلك عربية خاصة.",
  },
  "Is breakfast available at the camp?": {
    q: "الفطار متاح في الكامب؟",
    a: "أيوه، الفطار متاح.",
  },
  "Is there a menu?": {
    q: "فيه منيو؟",
    a: "أيوه، المنيو موجود في صفحة المنيو على الموقع، وفي الكامب كمان.",
  },
  "Is there Wi-Fi?": {
    q: "فيه واي فاي؟",
    a: "لأ، مفيش واي فاي في الكامب.",
  },
  "Is there parking?": {
    q: "فيه مكان لركن العربيات؟",
    a: "أيوه، فيه مكان لركن العربيات.",
  },
  "Are children welcome?": {
    q: "الأطفال مرحب بيهم؟",
    a: "أيوه، والأطفال لحد 6 سنين بيقعدوا مجانًا.",
  },
  "Are pets allowed?": {
    q: "الحيوانات الأليفة مسموحة؟",
    a: "أيوه، مسموحة.",
  },
  "Can I snorkel from the beach?": {
    q: "أقدر أعمل سنوركلنج من الشاطئ؟",
    a: "أيوه. الأفضل تجيب معداتك معاك، بس الكامب عنده معدات للي مجابهاش.",
  },
};

const BY_KEY = new Map<string, ArabicFaq>(
  Object.entries(ENTRIES).map(([en, ar]) => [normalizeFaqKey(en), ar]),
);

export function arabicFaqFor(englishQuestion: string | undefined): ArabicFaq | undefined {
  if (!englishQuestion) return undefined;
  return BY_KEY.get(normalizeFaqKey(englishQuestion));
}
