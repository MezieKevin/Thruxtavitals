import Link from "next/link";
import { GoBackButton } from "@/components/GoBackButton";
import {
  friendlyAttemptLabel,
  relatedAdminPages,
} from "@/lib/notFoundSuggestions";

export function AdminNotFound({
  pathname,
  title = "We couldn’t get you here",
}: {
  pathname: string;
  title?: string;
}) {
  const attempt = friendlyAttemptLabel(pathname);
  const pages = relatedAdminPages(pathname);
  const intro =
    attempt === "that page"
      ? "That admin link is missing or moved. Go back or open one of these desk pages."
      : `Nothing matched ${attempt}. Go back, or jump to a related admin page below.`;

  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-400">404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-500">{intro}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        <GoBackButton className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 soft-press hover:bg-zinc-50" />
        <Link
          href="/admin"
          className="rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white soft-press hover:bg-zinc-800"
        >
          Orders desk
        </Link>
        <Link
          href="/admin/products"
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 soft-press hover:bg-zinc-50"
        >
          Products
        </Link>
      </div>

      <div className="mt-8">
        <h2 className="text-sm font-semibold text-zinc-900">Related admin pages</h2>
        <p className="mt-1 text-xs text-zinc-500">Picked from the path you tried.</p>
        <ul className="mt-4 space-y-2">
          {pages.map((page) => (
            <li key={page.href}>
              <Link
                href={page.href}
                className="flex items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 transition hover:border-zinc-300 hover:bg-zinc-50"
              >
                <span>
                  <span className="block text-sm font-semibold text-zinc-950">{page.label}</span>
                  <span className="mt-0.5 block text-xs text-zinc-500">{page.hint}</span>
                </span>
                <span className="shrink-0 text-xs font-medium text-zinc-400">Open</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
