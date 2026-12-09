"use client";

import { useState } from "react";
import { updateCart } from "@/lib/cartClient";

export function AddToCartButton({
  slug,
  available,
  className,
  onBeforeAdd,
}: {
  slug: string;
  available: boolean;
  className?: string;
  onBeforeAdd?: () => boolean;
}) {
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState("");

  async function add() {
    if (onBeforeAdd && !onBeforeAdd()) return;
    setPending(true);
    setNote("");
    try {
      await updateCart({ slug, increment: true });
      setNote("Added");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Could not add");
    }
    setPending(false);
  }

  if (!available) return null;

  return (
    <div className={className}>
      <button
        type="button"
        disabled={pending}
        onClick={() => void add()}
        className="inline-flex w-full items-center justify-center rounded-full bg-[#c9fa49] px-8 py-2.5 text-sm font-semibold text-black transition hover:brightness-95 disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add to cart"}
      </button>
      {note ? <p className="mt-1 text-center text-xs font-medium text-black/60">{note}</p> : null}
    </div>
  );
}
