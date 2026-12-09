export type ProductSectionBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "group"; title: string; text: string };

export type ProductSection = {
  heading: string;
  blocks: ProductSectionBlock[];
};

export type Product = {
  slug: string;
  name: string;
  subtitle: string;
  brand?: string;
  image: string;
  imageAlt: string;
  /** Optional lifestyle / secondary photo shown on the product page. */
  lifestyleImage?: string;
  specs: string[];
  tagline: string;
  benefits: { title: string; description: string }[];
  detailIntro: string;
  sections: ProductSection[];
  priceNgn?: number;
  compareAtNgn?: number;
  promoLabel?: string;
  stockQty?: number;
  available?: boolean;
  stockNote?: string;
  showOnHome?: boolean;
  variants?: { key: string; label: string; options: string[] }[];
};

export const PRODUCTS: Product[] = [
  {
    slug: "coq10",
    name: "CoQ10 200mg (Ubiquinone)",
    subtitle: "Supports cellular energy, fertility, and heart health",
    brand: "New Leaf Products",
    image: "/images/CoQ10.jpeg",
    imageAlt: "CoQ10 supplement bottle with heart health branding",
    lifestyleImage: "/images/thruxta.png",
    specs: [
      "Strength: 200mg Ubiquinone CoQ10 per capsule",
      "120 capsules per bottle",
      "Food supplement for cardiovascular support",
    ],
    tagline: "Supports cellular energy, fertility, and heart health",
    benefits: [
      {
        title: "Fertility Support",
        description:
          "Improves egg quality and ovarian reserve in women, and sperm motility and concentration in men.",
      },
      {
        title: "Heart & Energy",
        description:
          "Supports healthy blood pressure, heart function, and daily energy as CoQ10 levels decline with age.",
      },
      {
        title: "Clear dose",
        description: "1 capsule (200mg) daily with food — exact strength shown on every bottle.",
      },
    ],
    detailIntro:
      "Coenzyme Q10 is a vitamin-like substance every cell needs to produce energy. Levels decline after 35–40 — CoQ10 200mg helps replenish them.",
    sections: [
      {
        heading: "Why Your Body Needs CoQ10 After 40",
        blocks: [
          {
            type: "p",
            text: "Coenzyme Q10 (CoQ10) is a vitamin-like substance that every cell in your body needs to produce energy. It is naturally found in small amounts in foods like meat and seafood, and your body can make it, but production declines significantly after age 35–40.",
          },
          {
            type: "p",
            text: "When CoQ10 levels drop, many people experience:",
          },
          {
            type: "ul",
            items: [
              "Constant tiredness and low energy that rest doesn’t fix",
              "Reduced fertility (poor egg quality in women, low sperm motility & count in men)",
              "Weaker heart function and higher blood pressure risk",
              "Slower recovery after daily activities or exercise",
              "General feeling of aging faster than expected",
            ],
          },
          {
            type: "p",
            text: "CoQ10 200mg helps replenish these declining levels so your cells can produce energy efficiently again.",
          },
        ],
      },
      {
        heading: "What is Coenzyme Q10?",
        blocks: [
          {
            type: "p",
            text: "CoQ10 is like a spark plug inside your cells. It plays two major roles:",
          },
          {
            type: "ol",
            items: [
              "Energy Production — It helps your mitochondria (the powerhouses of your cells) create ATP, the fuel your body uses for everything, from walking and thinking to heartbeats and reproduction.",
              "Antioxidant Protection — It protects your cells from damage caused by free radicals (harmful molecules that increase with age and stress).",
            ],
          },
          {
            type: "p",
            text: "It is highly concentrated in organs that need the most energy: the heart, kidneys, liver, and reproductive organs.",
          },
        ],
      },
      {
        heading: "Other Benefits of CoQ10 200mg",
        blocks: [
          {
            type: "group",
            title: "Fertility Support (For Both Men & Women)",
            text: "Improves egg quality and ovarian reserve in women (especially over 35). Enhances sperm motility (movement) and concentration in men. Many reproductive specialists recommend CoQ10 to couples trying to conceive.",
          },
          {
            type: "group",
            title: "Sexual Health & Vitality",
            text: "Supports better blood flow and cellular energy, which helps maintain healthy sexual desire and performance for both men and women.",
          },
          {
            type: "group",
            title: "Heart & Cardiovascular Health",
            text: "Supports healthy blood pressure and overall heart function — very important as we age.",
          },
          {
            type: "group",
            title: "Daily Energy & Reduced Fatigue",
            text: "Helps you feel more energetic, productive, and less tired during the day.",
          },
          {
            type: "group",
            title: "General Wellness",
            text: "May also support brain health, migraine relief, and recovery from physical stress.",
          },
          {
            type: "p",
            text: "Recommended Dosage: Take 1 capsule (200mg) daily with food for better absorption, or as directed by your doctor.",
          },
          {
            type: "p",
            text: "We clearly show the exact dosage, number of capsules, and serving suggestions on every bottle and every page so you always take the right and safe amount. For women preparing for pregnancy or IVF, higher doses (300–600mg) may be recommended by your doctor — start 3–6 months ahead.",
          },
        ],
      },
    ],
  },
  {
    slug: "testosterone-booster-plus",
    name: "Testosterone Booster Plus",
    subtitle: "Natural support for energy, drive, and vitality after 40",
    image: "/images/testosterone.jpeg",
    imageAlt: "Testosterone Booster Plus bottle — Shilajit and Ashwagandha blend",
    specs: [
      "Size: 60 Vegetarian Capsules",
      "Key Ingredients: Shilajit + Ashwagandha + Zinc",
      "Dietary supplement",
    ],
    tagline: "Natural support for energy, drive, and vitality after 40",
    benefits: [
      {
        title: "Sexual desire & performance",
        description: "Helps increase libido, improve sexual stamina, and support better performance.",
      },
      {
        title: "Energy & fertility",
        description: "Supports natural energy, reduces fatigue, and aids sperm production and quality in men.",
      },
      {
        title: "Clear dose",
        description: "2 capsules daily with food — vegetarian capsules, easy to swallow.",
      },
    ],
    detailIntro:
      "A natural dietary supplement with Shilajit, Ashwagandha, and Zinc to help support healthy testosterone levels safely after 40.",
    sections: [
      {
        heading: "Why You Need Testosterone Support After 40",
        blocks: [
          {
            type: "p",
            text: "As you get older (especially from age 30 onwards), your body’s natural testosterone levels drop by about 1–2% every year.",
          },
          {
            type: "p",
            text: "Testosterone is the primary hormone responsible for:",
          },
          {
            type: "ul",
            items: [
              "Sexual desire (libido)",
              "Sperm production and fertility",
              "Muscle strength and bone density",
              "Energy, mood, and motivation",
              "Deeper voice, body hair, and overall masculinity (in men)",
            ],
          },
          {
            type: "p",
            text: "When testosterone decreases, many people experience:",
          },
          {
            type: "ul",
            items: [
              "Reduced sex drive and weaker erections",
              "Low energy and constant fatigue",
              "Loss of muscle tone and increased body fat",
              "Lower confidence and mood changes",
              "Reduced fertility",
            ],
          },
          {
            type: "p",
            text: "Testosterone Booster Plus is a natural dietary supplement formulated to help your body support healthy testosterone levels safely, without the risks associated with synthetic testosterone therapy.",
          },
        ],
      },
      {
        heading: "How Testosterone Booster Plus Helps You",
        blocks: [
          {
            type: "p",
            text: "This is not a medicine or a “cure”. It is a carefully formulated supplement with powerful natural ingredients (Shilajit, Ashwagandha, and Zinc) that work together to:",
          },
          {
            type: "ul",
            items: [
              "Boost Sexual Desire & Performance — Helps increase libido, improve sexual stamina, and support better performance in intimate relationships.",
              "Increase Natural Energy & Reduce Fatigue — Feel more energetic for daily work and family life.",
              "Support Fertility — Aids sperm production and quality in men.",
              "Improve Strength & Recovery — Better muscle tone, faster workout recovery, and stronger bones.",
              "Enhance Mood & Mental Clarity — Feel more confident, motivated, and mentally sharp.",
            ],
          },
          {
            type: "p",
            text: "Perfect for men over 50, and also beneficial for women over 40 who want hormonal balance and vitality support.",
          },
        ],
      },
      {
        heading: "Other Key Benefits of using Testosterone Booster Plus Supplements",
        blocks: [
          {
            type: "ul",
            items: [
              "Increases sexual drive and performance",
              "Supports natural testosterone production",
              "Reduces tiredness and fatigue",
              "Promotes better energy and stamina",
              "Helps maintain muscle mass and bone strength",
              "Supports brain function and overall vitality",
              "Made with vegetarian capsules, easy to swallow",
            ],
          },
          {
            type: "p",
            text: "Recommended Dosage: Take 2 capsules daily with food, preferably in the morning or as directed on the label.",
          },
          {
            type: "p",
            text: "We clearly display the exact dosage, number of capsules, and serving size on every bottle and every page so you know you are taking the right and safe amount. Always follow the recommended dose.",
          },
        ],
      },
    ],
  },
];

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}
