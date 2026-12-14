export type Locale = "en" | "ar";

export type Localized = { en?: string; ar?: string } | undefined | null;

export type SanityImage = {
  _type?: "image";
  asset?: { _ref: string; _type: "reference" };
  hotspot?: { x?: number; y?: number; width?: number; height?: number };
  crop?: { left?: number; right?: number; top?: number; bottom?: number };
};

export type SectionHeading = { tag?: Localized; title?: Localized; subtitle?: Localized };

export type SiteSettings = {
  campName?: string;
  logo?: SanityImage;
  footerText?: Localized;
  rating?: number;
  reviewCount?: number;
  whatsappNumber?: string;
  whatsappMessage?: Localized;
  phoneDisplay?: string;
  mapsUrl?: string;
  bookingUrl?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  instagramHandle?: string;
  vrTourUrl?: string;
  siteUrl?: string;
  metaTitle?: Localized;
  metaDescription?: Localized;
  ogImage?: SanityImage;
  gaId?: string;
  showPrices?: boolean;
  offersEnabled?: boolean;
  multipleOffers?: boolean;
};

export type PageHeader = { title?: Localized; intro?: Localized; image?: SanityImage; seoTitle?: Localized; seoDescription?: Localized };

export type GalleryEntry = { _key: string; image?: SanityImage; alt?: Localized; wide?: boolean };
export type GalleryVideo = { _key: string; videoUrl?: string; poster?: SanityImage; alt?: Localized; wide?: boolean };

export type HomePage = {
  hero?: { badge?: Localized; title?: Localized; subtitle?: Localized; image?: SanityImage; mobileImage?: SanityImage };
  vrSection?: { title?: Localized; subtitle?: Localized; image?: SanityImage };
  about?: {
    heading?: SectionHeading;
    paragraphs?: Localized[];
    image?: SanityImage;
    stats?: { _key: string; value?: string; label?: Localized }[];
  };
  reviewsHeading?: SectionHeading;
  ctaBand?: { title?: Localized; subtitle?: Localized };
  gallery?: GalleryEntry[];
  galleryVideos?: GalleryVideo[];
  videoUrl?: string;
  videoPoster?: SanityImage;
};

export type Pages = {
  cabins?: PageHeader;
  experiences?: PageHeader;
  gallery?: PageHeader;
  videoHeading?: SectionHeading;
  tour?: PageHeader;
  booking?: PageHeader;
  pricesHeading?: SectionHeading;
  formHeading?: SectionHeading;
  about?: PageHeader;
  contactHeading?: SectionHeading;
  offers?: PageHeader;
};

export type BlockedRange = { from?: string; to?: string; note?: string };

export type Cabin = {
  _id: string;
  _updatedAt?: string;
  slug?: string;
  previousSlugs?: string[];
  name?: Localized;
  description?: Localized;
  seoTitle?: Localized;
  seoDescription?: Localized;
  tag?: Localized;
  image?: SanityImage;
  details?: Localized[];
  standardAmenities?: string[];
  amenities?: Localized[];
  blockedDates?: BlockedRange[];
  photos?: (SanityImage & { _key: string })[];
};
export type Activity = { _id: string; name?: Localized; description?: Localized; icon?: string; image?: SanityImage };
export type PricePlan = {
  _id: string;
  name?: Localized;
  priceEgyptian?: number;
  priceForeigner?: number;
  currency?: string;
  unit?: Localized;
  guestsIncluded?: number;
  features?: Localized[];
  featured?: boolean;
  badge?: Localized;
};
export type Review = {
  _id: string;
  author?: string;
  text?: string;
  rating?: number;
  source?: string;
  badge?: string;
  date?: string;
};

export type Faq = {
  _id: string;
  question?: Localized;
  answer?: Localized;
};

export type Offer = {
  _id: string;
  title?: Localized;
  description?: Localized;
  image?: SanityImage;
  startDate?: string;
  endDate?: string;
  priceEgyptian?: number;
  priceForeigner?: number;
  currency?: string;
  unit?: Localized;
  tickerText?: Localized;
  planName?: Localized;
};

export type Labels = Record<string, Localized>;

export type LegalSection = { _key: string; heading?: Localized; body?: Localized };
export type LegalPages = {
  privacyTitle?: Localized;
  privacyUpdatedAt?: string;
  privacySections?: LegalSection[];
  termsTitle?: Localized;
  termsUpdatedAt?: string;
  termsSections?: LegalSection[];
};

export type MenuDoc = {
  showMenu?: boolean;
  title?: Localized;
  place?: Localized;
  hint?: Localized;
  currency?: Localized;
  whatsappNumber?: string;
  priceDigits?: "latin" | "arabic";
  sections?: {
    _key: string;
    title?: Localized;
    kicker?: Localized;
    art?: string;
    note?: Localized;
    items?: { _key: string; name?: Localized; price?: number | null; priceText?: string; note?: Localized; image?: SanityImage; hidden?: boolean }[];
  }[];
};

export type PageData = {
  settings: SiteSettings | null;
  home: HomePage | null;
  pages: Pages | null;
  menu: MenuDoc | null;
  legal: LegalPages | null;
  labels: Labels | null;
  cabins: Cabin[];
  activities: Activity[];
  prices: PricePlan[];
  reviews: Review[];
  faqs: Faq[];
  updatedAt: string | null;
  offers: Offer[];
};
