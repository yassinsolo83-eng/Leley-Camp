import { tr } from "@/lib/i18n";
import { arabicFaqFor } from "@/lib/faqArabic";
import type { Faq, Locale } from "@/lib/sanity/types";

type Props = { faqs: Faq[]; lang: Locale; title: string };

// Closed by default. The structured data below is built from the very same text that is on the page.
export default function FaqList({ faqs, lang, title }: Props) {
  const items = faqs
    .map((f) => {
      // Arabic typed in the Studio always wins; the built-in Egyptian Arabic text only fills the gaps.
      const fallback = lang === "ar" ? arabicFaqFor(f.question?.en) : undefined;
      return {
        id: f._id,
        q: (lang === "ar" && f.question?.ar?.trim()) || fallback?.q || tr(f.question, lang),
        a: (lang === "ar" && f.answer?.ar?.trim()) || fallback?.a || tr(f.answer, lang),
      };
    })
    .filter((f) => f.q && f.a);
  if (!items.length) return null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <section className="section faq" aria-labelledby="faq-title">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container">
        <div className="heading">
          <h2 id="faq-title" className="heading-title">{title}</h2>
        </div>
        <div className="faq-list">
          {items.map((f) => (
            <details key={f.id} className="faq-item">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
