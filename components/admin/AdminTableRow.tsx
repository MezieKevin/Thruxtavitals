"use client";

import { useRouter } from "next/navigation";

function isInteractive(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest("a, button, input, select, textarea, label"));
}

export function AdminTableRow({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();

  return (
    <tr
      className={`cursor-pointer border-t border-zinc-100 hover:bg-zinc-50/80 ${className}`}
      title="Double-click to open"
      onDoubleClick={(event) => {
        if (isInteractive(event.target)) return;
        router.push(href);
      }}
    >
      {children}
    </tr>
  );
}

export function AdminCardLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();

  return (
    <article
      className={`cursor-pointer ${className}`}
      title="Double-click to open"
      onDoubleClick={(event) => {
        if (isInteractive(event.target)) return;
        router.push(href);
      }}
    >
      {children}
    </article>
  );
}
