import type { Labels, Locale, Localized } from "./sanity/types";
import { ARABIC_LABELS } from "./arabicLabels";

export const LOCALES: Locale[] = ["en", "ar"];

export function isLocale(value: string): value is Locale {
  return (LOCALES as string[]).includes(value);
}

export function otherLocale(lang: Locale): Locale {
  return lang === "en" ? "ar" : "en";
}

/** Picks the text for the current language, falling back to English when a translation is empty. */
export function tr(value: Localized, lang: Locale): string {
  if (!value) return "";
  return (value[lang] || value.en || "").trim();
}

/** English defaults for interface text. Translations (and edits) come from "Interface text" in the Studio. */
export const DEFAULT_LABELS = {
  navHome: "Home",
  navCabins: "Cabins",
  navExperiences: "Experiences",
  navGallery: "Gallery",
  navBooking: "Prices & Booking",
  navAbout: "About",
  navTour: "360° tour",
  menu: "Menu",
  bookNow: "Book now",
  languageName: "English",
  heroCta: "Book your stay",
  whatsappUs: "WhatsApp us",
  ourStory: "Read our story",
  tourCta: "Virtual tour",
  fullscreen: "Full screen",
  openInNewTab: "Open in a new tab",
  moreReviews: "More reviews",
  viewCabin: "View cabin",
  allCabins: "See all cabins",
  allExperiences: "See all experiences",
  seeAllPhotos: "See all photos",
  galleryAll: "All",
  galleryPhotosOnly: "Photos",
  galleryVideosOnly: "Videos",
  bookThisCabin: "Book this cabin",
  otherCabins: "Other cabins",
  amenities: "What's inside",
  amenitySingleBed: "Single bed",
  amenityTwinBed: "Twin bed",
  amenityBalcony: "Balcony",
  amenityAc: "Air conditioner",
  amenityPrivateBathroom: "Private bathroom",
  launchTour: "Launch tour",
  vrHint: "Drag to look around",
  close: "Close",
  previous: "Previous",
  next: "Next",
  ratedByGuests: "Google rating",
  faqTitle: "Frequently asked questions",
  viewOnMaps: "Open in Google Maps",
  basedOnReviews: "Based on verified Google reviews",
  choosePlan: "Choose this",
  askForPrice: "Ask for price",
  formName: "Full name",
  formPhone: "Phone / WhatsApp",
  formPhoneCountry: "Country code",
  formEmail: "Email (optional)",
  formCheckIn: "Check-in",
  formCheckOut: "Check-out",
  formGuests: "Guests",
  formCabin: "Cabin",
  formAnyCabin: "No preference",
  formPlan: "Package",
  formNoPlan: "Not sure yet",
  formGuestType: "Guest type",
  guestEgyptian: "Egyptian",
  guestForeigner: "Foreigner / Tourist",
  formMessage: "Anything we should know? (optional)",
  formSubmit: "Send request",
  formSending: "Sending…",
  formSuccess: "Almost done. Your booking is not complete until you send the message on WhatsApp.",
  formError: "The request was not sent. Check the highlighted fields or message us on WhatsApp.",
  formMissing: "Please fill in your name, phone, dates and number of guests.",
  formDates: "Check-out must be after check-in.",
  formUnavailable: "This cabin is already booked for part of those dates. Pick different dates or another cabin.",
  formAvailable: "These dates are available for this cabin.",
  availabilityTitle: "Availability",
  availabilityBooked: "Booked",
  availabilityPrevMonth: "Previous month",
  availabilityNextMonth: "Next month",
  formAlsoWhatsapp: "Send your booking on WhatsApp",
  formGuestsFixed: "Fixed for this package",
  formPlanSelected: "Package selected",
  formPlanClear: "Change",
  formPromoCode: "Promo code (optional)",
  formPromoChecking: "Checking…",
  formPromoApplied: "Code applied",
  formPromoInvalid: "This code isn't valid",
  formWelcomeBack: "Welcome back, {name}!",
  formSignInHeading: "Sign in to book",
  formSignInBody: "We'll email you a one-tap link — no password needed.",
  formSignInEmail: "Your email",
  formSignInSubmit: "Send sign-in link",
  formSignInSending: "Sending…",
  formSignInSent: "Check your inbox — we sent you a sign-in link. It's valid for 15 minutes.",
  formSignInError: "Couldn't send the link. Please try again or message us on WhatsApp.",
  formSignedInAs: "Signed in as",
  formSignOut: "Sign out",
  formActiveHeading: "You already have a request in progress",
  formActiveStatus: "Status",
  formActiveChange: "Message us on WhatsApp to change it",
  formLoginExpired: "That link expired. Enter your email again below.",
  formLoginError: "Something went wrong signing you in. Please try again.",
  formGuestPrompt: "Prefer to send your details on WhatsApp instead?",
  formGuestBack: "Sign in instead",
  bookOnBooking: "Book on Booking.com",
  bookOnBookingSub: "Check availability & prices",
  vrCard: "Virtual 360° tour",
  vrCardSub: "Explore before you arrive",
  facebookCard: "Follow on Facebook",
  facebookCardSub: "Photos, videos & updates",
  instagramCard: "Follow on Instagram",
  callUs: "Call us",
  footerExplore: "Explore",
  footerContact: "Contact & links",
  googleMaps: "Google Maps",
  vrTour: "VR tour",
  facebook: "Facebook",
  instagram: "Instagram",
  allRights: "All rights reserved.",
  visitors: "visitors",
  chatWithUs: "Chat with us",
  skipToContent: "Skip to content",
  notFound: "This page doesn't exist.",
  backHome: "Back to home",
  navPrivacy: "Privacy Policy",
  navTerms: "Terms & Conditions",
  legalUpdated: "Last updated",
  navOffers: "Offers",
  offerBadge: "Special offer",
  offerView: "View offer",
  offerBook: "Book this offer",
  offerDates: "Dates",
  offerSelected: "Offer selected",
  offersEmpty: "There are no offers right now. Check back soon.",
};

export type LabelKey = keyof typeof DEFAULT_LABELS;
export type Dictionary = Record<LabelKey, string>;

export function buildDictionary(labels: Labels | null, lang: Locale): Dictionary {
  const dict = {} as Dictionary;
  for (const key of Object.keys(DEFAULT_LABELS) as LabelKey[]) {
    // On the Arabic page: Studio Arabic first, then the built-in Egyptian Arabic, then English.
    dict[key] =
      lang === "ar"
        ? labels?.[key]?.ar?.trim() || ARABIC_LABELS[key] || tr(labels?.[key], lang) || DEFAULT_LABELS[key]
        : tr(labels?.[key], lang) || DEFAULT_LABELS[key];
  }
  return dict;
}

/** Builds a link for the current language, e.g. path("/cabins") -> "/ar/cabins". */
export function localePath(lang: Locale, path = "") {
  return `/${lang}${path === "/" ? "" : path}`;
}

/** Numbers always use Western digits so prices, phone numbers and counts read the same in both languages. */
export const formatNumber = (n: number) => n.toLocaleString("en-US");

export function whatsappLink(number: string | undefined, message: string) {
  const digits = (number || "").replace(/\D/g, "");
  if (!digits) return "";
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}

/** "4 months ago" in the page language, computed from the review date. */
export function timeAgo(date: string | undefined, lang: Locale): string {
  if (!date) return "";
  const then = new Date(date).getTime();
  if (Number.isNaN(then)) return "";
  const days = Math.round((Date.now() - then) / 86_400_000);
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  if (days < 30) return rtf.format(-Math.max(days, 0), "day");
  if (days < 365) return rtf.format(-Math.round(days / 30), "month");
  return rtf.format(-Math.round(days / 365), "year");
}
