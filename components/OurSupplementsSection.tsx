import Link from "next/link";
import { getSiteCopy } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import { brandParts } from "@/lib/siteCopy";

const SUPPLEMENTS = [
  {
    href: "/order/coq10",
    name: "CoQ10 200mg (Ubiquinone)",
    line: "Power Your Body From Within • Support Fertility • Strengthen Your Heart.",
    intro:
      "CoQ10 helps your body produce energy at the cellular level and acts as a strong antioxidant.",
    doesTitle: "What CoQ10 Does For You",
    points: [
      {
        title: "Fertility Support",
        body: "Improves egg quality in women and sperm motility + concentration in men. Research shows CoQ10 supplementation can significantly help couples trying to conceive.",
      },
      {
        title: "Sexual Health",
        body: "Better blood flow and cellular energy support healthy sexual desire and performance for both men and women.",
      },
      {
        title: "Cardiovascular Health",
        body: "Supports heart function, helps manage blood pressure, and promotes overall cardiovascular vitality.",
      },
      {
        title: "Daily Energy",
        body: "Reduces fatigue so you stay productive and active.",
      },
    ],
    dose: "Recommended Dose: 200mg once daily (taken with food for best absorption). The exact dose and serving suggestions are clearly stated on every product page and bottle. Strictly follow it for safe and effective results.",
  },
  {
    href: "/order/testosterone-booster-plus",
    name: "Testosterone Booster Plus",
    line: "Shilajit + Ashwagandha + Zinc • 60 Vegetarian Capsules",
    intro: "Naturally support healthy testosterone levels in the safest way.",
    doesTitle: "What Testosterone Booster Does For You",
    points: [
      {
        title: "Sexual Desire & Performance",
        body: "Helps boost libido (sex drive), improves sexual performance, and supports overall satisfaction in intimate relationships.",
      },
      {
        title: "Energy, Strength & Recovery",
        body: "More drive for daily tasks, better workout recovery, and improved stamina.",
      },
      {
        title: "Mood & Vitality",
        body: "Supports confidence, motivation, and mental sharpness.",
      },
      {
        title: "Fertility Support",
        body: "Aids sperm production and quality in men.",
      },
    ],
    dose: "Recommended Dose: Follow the clear instructions on every bottle (typically 2 capsules daily). We show exact dosages, capsule count, and serving size on every page so you always know the right amount to take.",
  },
] as const;

export async function OurSupplementsSection() {
  const [copy, cms] = await Promise.all([getSiteCopy(), isCmsPreview()]);
  const heading = brandParts(copy.supplementsHeading);
  return (
    <section
      id="our-supplements"
      className="scroll-mt-20 border-t border-black/10 bg-background px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-6xl">
        <h2
          className="text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl"
          data-cms={cms ? "supplementsHeading" : undefined}
        >
          {heading.lead}
          {heading.accent ? <span className="text-accent-outlined"> {heading.accent}</span> : null}
        </h2>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {SUPPLEMENTS.map((item) => (
            <article
              key={item.name}
              data-cms-hint={cms ? `/admin/products/${item.href.replace("/order/", "")}` : undefined}
              className="flex flex-col rounded-2xl border-2 border-black bg-white p-6 sm:p-8"
            >
              <h3 className="text-xl font-semibold tracking-tight text-black sm:text-2xl">
                {item.name}
              </h3>
              <p className="mt-2 text-sm font-medium text-black/70">{item.line}</p>
              <p className="mt-4 text-sm leading-relaxed text-black/75">{item.intro}</p>

              <h4 className="mt-6 text-sm font-semibold uppercase tracking-wider text-black">
                {item.doesTitle}
              </h4>
              <ul className="mt-4 space-y-4">
                {item.points.map((point) => (
                  <li key={point.title} className="flex gap-3 text-sm leading-relaxed text-black/80">
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full border border-black bg-[#c9fa49]"
                      aria-hidden
                    />
                    <span>
                      <span className="font-semibold text-black">{point.title}:</span> {point.body}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="mt-6 rounded-xl bg-black px-4 py-4 text-sm leading-relaxed text-white/90">
                {item.dose}
              </p>

              <div className="mt-6 lg:mt-auto lg:pt-6">
                <Link
                  href={item.href}
                  className="inline-flex w-fit rounded-full bg-[#c9fa49] px-5 py-2.5 text-sm font-semibold text-black hover:brightness-95"
                >
                  View product
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
