import Image from "next/image";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getContext, getPageData, pageMetadata } from "@/lib/data";
import { MENU_TEXT, resolveMenu } from "@/lib/menu";
import MenuBoard from "@/components/MenuBoard";
import { ArrowDownIcon } from "@/components/icons";

export const revalidate = 60;

// Same number the booking form uses when the Studio has none.
const DEFAULT_WHATSAPP = "201274057142";

export async function generateMetadata({ params }: PageProps<"/[lang]/menu">) {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { menu } = await getPageData();
  if (menu?.showMenu === false) return {};
  const en = MENU_TEXT.en;
  const ar = MENU_TEXT.ar;
  return pageMetadata(lang, "/menu", {
    title: { en: menu?.title?.en || en.title, ar: menu?.title?.ar || ar.title },
    seoTitle: { en: en.seoTitle, ar: ar.seoTitle },
    seoDescription: { en: en.seoDescription, ar: ar.seoDescription },
  });
}

export default async function MenuPage({ params }: PageProps<"/[lang]/menu">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const ctx = await getContext(lang);
  const menu = resolveMenu(ctx.menu, lang);
  // The Studio's Menu document controls whether the page exists.
  if (!menu.open) notFound();
  // Cabin names come straight from the Cabins in the Studio, so adding, renaming or removing one updates the menu.
  const cabins = ctx.cabins.map((c) => c.name?.[lang] || c.name?.en || "").filter(Boolean);
  const whatsappNumber = menu.whatsappNumber || ctx.settings?.whatsappNumber || DEFAULT_WHATSAPP;

  return (
    <div className="menu-page">
      <header className="menu-masthead">
        <div className="menu-lockup">
          <Image className="menu-candle" src="/menu/candle.webp" width={73} height={200} alt="" unoptimized />
          <span className="menu-rule" aria-hidden="true" />
          <Image className="menu-logo" src={ctx.logoUrl} width={340} height={356} alt={ctx.campName} priority />
          <span className="menu-rule" aria-hidden="true" />
          <Image className="menu-candle" src="/menu/candle.webp" width={73} height={200} alt="" unoptimized />
        </div>
        <h1 className="menu-title display">{menu.title}</h1>
        <p className="menu-place">{menu.place}</p>
        <p className="menu-hint">{menu.hint}</p>
        <div className="menu-ask">
          <strong>{MENU_TEXT[lang].askTitle}</strong>
          <span>{MENU_TEXT[lang].askNote}</span>
          <span className="menu-ask-arrow"><ArrowDownIcon /></span>
        </div>
      </header>
      <MenuBoard lang={lang} groups={menu.groups} currency={menu.currency} whatsappNumber={whatsappNumber} digits={menu.digits} cabins={cabins} />
    </div>
  );
}
