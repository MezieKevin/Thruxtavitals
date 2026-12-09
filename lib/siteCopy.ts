export const SITE_COPY_DEFAULTS = {
  brandName: "Thruxta Vitals",
  logoImage: "",
  phone: "07084706535",
  email: "",
  address: "No 14 Oyeyinka Williams Street, Ejigbo, Lagos",
  hours: "Call or text: 9am–6pm · WhatsApp: 24/7",
  footerBlurb:
    "Thruxta Vitals is a Nigerian wellness brand offering trusted, health supplements to support natural energy, sexual wellness, libido, reproductive health and overall vitality. We are committed to helping Nigerians live healthier, more energetic and fulfilling lives through quality wellness products.",
  heroEyebrow: "Energy · drive · fertility",
  heroHeadline: "Reclaim Your Energy, Drive & Fertility.",
  heroBody:
    "Premium CoQ10 and Testosterone Booster Plus designed for men and women. Support natural energy, sexual desire, reproductive health, and overall vitality with trusted, science-backed supplements.",
  homeHeroImage: "/images/home-hero.png",
  heroPay: "Pay on Delivery",
  heroWhatsapp: "WhatsApp Support 24/7",
  heroDelivery: "Fast Delivery Across Nigeria",
  heroShopCta: "Shop now",
  heroBestsellersCta: "See bestsellers",
  aboutEyebrow: "Understanding what’s happening in your body",
  aboutTitle: "Why you feel the slowdown",
  aboutBody:
    "As we age, two important substances in the body naturally decline: testosterone and coenzyme Q10 (CoQ10). Men and women both feel it when energy, drive, and fertility start to slip.",
  testosteroneTitle: "Testosterone",
  testosteroneBody:
    "Testosterone, in simple terms, is the hormone that gives you drive for sex, work, exercise, and daily motivation. It supports sperm production in men, bone strength, muscle, mood, and sexual desire. When testosterone levels drop, many people notice:",
  testosteronePoint1: "Reduced interest in sex (low libido)",
  testosteronePoint2: "Weaker erections or lower sexual performance",
  testosteronePoint3: "Less energy, slower recovery, and feeling “flat”",
  testosteronePoint4: "Lower confidence and motivation",
  coq10Title: "Coenzyme Q10 (CoQ10)",
  coq10Body:
    "CoQ10, in simple terms, is like the spark plug in every cell of your body. It helps your cells produce energy (called ATP) that powers your heart, muscles, brain, and reproductive organs. It also works as a powerful antioxidant that protects your cells from damage.",
  coq10Drop:
    "When CoQ10 levels drop — naturally as the body slows down, or from stress and illness — you may experience:",
  coq10Point1: "Constant tiredness and low energy",
  coq10Point2: "Poor heart function and higher blood pressure risk",
  coq10Point3:
    "Reduced fertility (lower egg quality in women, poor sperm motility and count in men)",
  coq10Point4: "Slower recovery and general weakness",
  aboutResult:
    "The result? You feel older than your age, with low productivity, reduced stamina, and challenges in your sex life and fertility goals.",
  aboutGoodNews:
    "Good news: you can support your body naturally with the right supplements at the right dose.",
  supplementsHeading: "Our Supplements",
  whyBuyTitle: "Why Buy From Thruxta Vitals?",
  whyBuyIntro: "You have many options, but here’s why thousands trust us:",
  why1Title: "Exact Right Dose Every Time",
  why1Body:
    "We don’t play games with your health. Every product page and bottle clearly shows the clinically supported dose you should follow.",
  why2Title: "Proven Ingredients",
  why2Body: "CoQ10 (Ubiquinone) and a powerful blend of Shilajit, Ashwagandha & Zinc that really work.",
  why3Title: "Made for Nigerians 40+",
  why3Body: "Formulated with our lifestyle and environment in mind.",
  why4Title: "Easy & Safe Shopping",
  why4Body: "Pay on Delivery (Cash or Bank Transfer). We confirm all details on WhatsApp before shipping.",
  why5Title: "Support",
  why5Body: "WhatsApp available 24/7 for questions, dosage guidance, or order tracking.",
  why6Title: "Results You Can Feel",
  why6Body: "Many customers report noticeable improvements in energy, drive, and vitality within weeks.",
  whyBuyClose:
    "Don’t settle for low energy and fading vitality. Give your body the support it needs to feel strong, passionate, and alive again.",
  floatingBar:
    "Take the first step toward higher energy, stronger desire, high libido and better fertility health.",
  promoLink: "Tap here",
  promoOffer: "for 20% off — shop now",
  promoCta: "Buy now",
  bestsellersTitle: "Our bestsellers",
  bestsellersBody:
    "CoQ10 for heart and energy. Men's vitality capsules. Clear labels, pay on delivery — we text you before anything ships.",
  bestsellersCta: "See full shop",
  shopEyebrow: "Shop",
  shopHeadline: "Choose what you need — Pay on Delivery",
  shopBody:
    "Browse our energy and vitality products, check the full specs, then place your order in a few taps.",
  shopHeroImage: "/images/shop-hero.png",
  shopPay: "Pay on Delivery",
  shopWhatsapp: "WhatsApp Support 24/7",
  shopDelivery: "Fast Delivery Across Nigeria",
  shopCta: "Shop now",
  reviewsHomeTitle: "What buyers say",
  reviewsHomeSummary: "5.0 average · real feedback on CoQ10 & Vitality Plus",
  reviewsShopTitle: "Buyer reviews",
  orderStartTitle: "Start your order",
  orderStartBody:
    "Choose a product, tap order, we reach out to confirm delivery and payment (pay when you receive).",
  orderStartCta: "Shop all products",
  otherProductsTitle: "Other products shoppers grab",
  productWhyHeading: "Why people choose this",
  productDisclaimer:
    "Dietary supplement — not medicine. Not intended to diagnose, treat, or cure. Ask your doctor if you are unsure.",
  productBackLink: "← Shop all products",
} as const;

export type SiteCopyKey = keyof typeof SITE_COPY_DEFAULTS;
export type SiteCopy = Record<SiteCopyKey, string>;

export const SITE_COPY_KEYS = Object.keys(SITE_COPY_DEFAULTS) as SiteCopyKey[];

export const OPTIONAL_COPY_KEYS = new Set<SiteCopyKey>([
  "logoImage",
  "email",
  "homeHeroImage",
  "shopHeroImage",
]);

export const IMAGE_COPY_KEYS = new Set<SiteCopyKey>([
  "logoImage",
  "homeHeroImage",
  "shopHeroImage",
]);

export function isImageCopy(key: string): key is SiteCopyKey {
  return IMAGE_COPY_KEYS.has(key as SiteCopyKey);
}

export const SETTINGS_KEYS = [
  "brandName",
  "logoImage",
  "phone",
  "email",
  "address",
  "hours",
  "footerBlurb",
] as const satisfies readonly SiteCopyKey[];

export const COPY_LABELS: Record<SiteCopyKey, string> = {
  brandName: "Brand name",
  logoImage: "Logo image",
  phone: "Phone",
  email: "Email",
  address: "Address",
  hours: "Hours",
  footerBlurb: "Footer line",
  heroEyebrow: "Hero eyebrow",
  heroHeadline: "Hero headline",
  heroBody: "Hero paragraph",
  homeHeroImage: "Home hero image",
  heroPay: "Pay on delivery line",
  heroWhatsapp: "WhatsApp line",
  heroDelivery: "Delivery line",
  heroShopCta: "Shop button",
  heroBestsellersCta: "Bestsellers button",
  aboutEyebrow: "About eyebrow",
  aboutTitle: "About heading",
  aboutBody: "About paragraph",
  testosteroneTitle: "Testosterone heading",
  testosteroneBody: "Testosterone paragraph",
  testosteronePoint1: "Testosterone point 1",
  testosteronePoint2: "Testosterone point 2",
  testosteronePoint3: "Testosterone point 3",
  testosteronePoint4: "Testosterone point 4",
  coq10Title: "CoQ10 heading",
  coq10Body: "CoQ10 paragraph",
  coq10Drop: "CoQ10 follow-up",
  coq10Point1: "CoQ10 point 1",
  coq10Point2: "CoQ10 point 2",
  coq10Point3: "CoQ10 point 3",
  coq10Point4: "CoQ10 point 4",
  aboutResult: "About result",
  aboutGoodNews: "About good news",
  supplementsHeading: "Supplements heading",
  whyBuyTitle: "Why buy heading",
  whyBuyIntro: "Why buy intro",
  why1Title: "Reason 1 title",
  why1Body: "Reason 1 text",
  why2Title: "Reason 2 title",
  why2Body: "Reason 2 text",
  why3Title: "Reason 3 title",
  why3Body: "Reason 3 text",
  why4Title: "Reason 4 title",
  why4Body: "Reason 4 text",
  why5Title: "Reason 5 title",
  why5Body: "Reason 5 text",
  why6Title: "Reason 6 title",
  why6Body: "Reason 6 text",
  whyBuyClose: "Why buy closing",
  floatingBar: "Floating bar",
  promoLink: "Promo link",
  promoOffer: "Promo offer",
  promoCta: "Promo button",
  bestsellersTitle: "Bestsellers heading",
  bestsellersBody: "Bestsellers paragraph",
  bestsellersCta: "Bestsellers button",
  shopEyebrow: "Shop eyebrow",
  shopHeadline: "Shop heading",
  shopBody: "Shop paragraph",
  shopHeroImage: "Shop hero image",
  shopPay: "Shop pay line",
  shopWhatsapp: "Shop WhatsApp line",
  shopDelivery: "Shop delivery line",
  shopCta: "Shop CTA",
  reviewsHomeTitle: "Home reviews heading",
  reviewsHomeSummary: "Home reviews summary",
  reviewsShopTitle: "Shop reviews heading",
  orderStartTitle: "Order heading",
  orderStartBody: "Order paragraph",
  orderStartCta: "Order button",
  otherProductsTitle: "Other products heading",
  productWhyHeading: "Product reasons heading",
  productDisclaimer: "Product disclaimer",
  productBackLink: "Back to shop link",
};

const MULTILINE = new Set<SiteCopyKey>([
  "footerBlurb",
  "address",
  "heroBody",
  "aboutBody",
  "testosteroneBody",
  "coq10Body",
  "coq10Drop",
  "aboutResult",
  "aboutGoodNews",
  "whyBuyIntro",
  "why1Body",
  "why2Body",
  "why3Body",
  "why4Body",
  "why5Body",
  "why6Body",
  "whyBuyClose",
  "floatingBar",
  "promoOffer",
  "bestsellersBody",
  "shopBody",
  "reviewsHomeSummary",
  "orderStartBody",
  "productDisclaimer",
]);

export function isMultilineCopy(key: SiteCopyKey): boolean {
  return MULTILINE.has(key);
}

export function isSettingsKey(key: string): boolean {
  return (SETTINGS_KEYS as readonly string[]).includes(key);
}

export function brandParts(name: string): { lead: string; accent: string } {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { lead: name.trim(), accent: "" };
  return { lead: parts.slice(0, -1).join(" "), accent: parts[parts.length - 1] ?? "" };
}
