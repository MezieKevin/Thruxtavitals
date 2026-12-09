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
      className="scroll-mt-20 border-t border-black/10 bg-[#eaf2d4] px-4 py-14 sm:px-6 sm:py-16"
    >
      <div className="mx-auto max-w-6xl">
        <CmsText
          id="whyBuyTitle"
          as="h2"
          className="text-center text-2xl font-semibold text-black sm:text-3xl"
        />
        <CmsText
          id="whyBuyIntro"
          as="p"
          className="mx-auto mt-3 max-w-2xl text-center text-sm text-black/70 sm:text-base"
        />
        <ul className="mx-auto mt-10 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {REASONS.map((reason) => (
            <li
              key={reason.title}
              className="flex gap-3 rounded-xl border border-black/10 bg-white/90 px-4 py-4 text-sm leading-relaxed text-black/80"
            >
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full border border-black bg-[#c9fa49]"
                aria-hidden
              />
              <span>
                <CmsText id={reason.title} className="font-semibold text-black" />
                {" — "}
                <CmsText id={reason.body} />
              </span>
            </li>
          ))}
        </ul>
        <CmsText
          id="whyBuyClose"
          as="p"
          className="mx-auto mt-8 max-w-2xl text-center text-sm font-medium leading-relaxed text-black sm:text-base"
        />
      </div>
    </section>
  );
}
