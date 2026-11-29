import { localeString, localeText, sectionHeading, pageHeader } from "./locale";
import { siteSettings } from "./siteSettings";
import { homePage } from "./homePage";
import { pages } from "./pages";
import { interfaceText } from "./interfaceText";
import { cabin, activity, pricePlan, review } from "./content";
import { inquiry } from "./inquiry";
import { promoCode } from "./promoCode";
import { customer } from "./customer";
import { legalSection, legalPages } from "./legal";
import { visitorCounter } from "./visitorCounter";
import { blockedDate } from "./blockedDate";
import { offer } from "./offer";
import { menu, menuSection, menuItem } from "./menu";
import { pnlSettings, pnlMonth, pnlYear } from "./pnl";

export const schemaTypes = [
  localeString, localeText, sectionHeading, pageHeader, legalSection,
  siteSettings, homePage, pages, legalPages, interfaceText, visitorCounter,
  cabin, activity, pricePlan, review, inquiry, promoCode, customer, blockedDate, offer,
  menu, menuSection, menuItem,
  pnlSettings, pnlMonth, pnlYear,
];

export const SINGLETONS = ["siteSettings", "homePage", "pages", "legalPages", "interfaceText", "visitorCounter", "menu", "pnlSettings"];
