import { CmsText } from "@/components/CmsText";
import type { SiteCopyKey } from "@/lib/siteCopy";

const REASONS: { title: SiteCopyKey; body: SiteCopyKey }[] = [
  { title: "why1Title", body: "why1Body" },
  { title: "why2Title", body: "why2Body" },
  { title: "why3Title", body: "why3Body" },
  { title: "why4Title", body: "why4Body" },
  { title: "why5Title", body: "why5Body" },
  { title: "why6Title", body: "why6Body" },
];

export function ClosingPitchSection() {
  return (
    <section
      id="why-buy"
      className="scroll-mt-20 border-t border-white/10 bg-band-ink px-4 py-16 sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-6xl">
        <CmsText
          id="whyBuyTitle"
          as="h2"
          className="text-center text-2xl font-semibold tracking-tight text-white sm:text-3xl"
        />
        <CmsText
          id="whyBuyIntro"
          as="p"
          className="mx-auto mt-3 max-w-2xl text-center text-sm text-white/65 sm:text-base"
        />
        <ul className="mx-auto mt-12 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {REASONS.map((reason) => (
            <li
              key={reason.title}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/80 p-5 shadow-[0_20px_40px_rgba(0,0,0,0.35)] transition duration-300 hover:-translate-y-0.5 hover:border-[#c9fa49]/45 hover:bg-zinc-900"
            >
              <span
                className="absolute inset-y-0 left-0 w-1 bg-[#c9fa49] transition group-hover:w-1.5"
                aria-hidden
              />
              <div className="pl-3">
                <span
                  className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#c9fa49]/35 bg-[#c9fa49]/10 text-sm font-bold text-[#c9fa49]"
                  aria-hidden
                >
                  →
                </span>
                <CmsText
                  id={reason.title}
                  as="p"
                  className="text-base font-semibold tracking-tight text-white"
                />
                <CmsText
                  id={reason.body}
                  as="p"
                  className="mt-2 text-sm leading-relaxed text-white/60"
                />
              </div>
            </li>
          ))}
        </ul>
        <CmsText
          id="whyBuyClose"
          as="p"
          className="mx-auto mt-10 max-w-2xl text-center text-sm font-medium leading-relaxed text-white/85 sm:text-base"
        />
      </div>
    </section>
  );
}
