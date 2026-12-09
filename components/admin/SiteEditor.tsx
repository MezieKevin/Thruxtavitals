"use client";

import { useEffect, useRef, useState } from "react";
import { FieldCharCount } from "@/components/admin/FieldCharCount";
import { ImagePickerField } from "@/components/admin/ImagePickerField";
import { clampText, copyFieldMax } from "@/lib/fieldLimits";
import {
  COPY_LABELS,
  IMAGE_COPY_KEYS,
  isImageCopy,
  isMultilineCopy,
  isSettingsKey,
  SETTINGS_KEYS,
  SITE_COPY_KEYS,
  type SiteCopy,
  type SiteCopyKey,
} from "@/lib/siteCopy";

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900";

function hintMessage(href: string) {
  if (href.includes("/admin/reviews")) {
    return "Reviews are edited on the Reviews page. Go there now?";
  }
  return "Products are edited on the Products page. Go there now?";
}

export function SiteEditor({ initial }: { initial: SiteCopy }) {
  const [copy, setCopy] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [active, setActive] = useState<SiteCopyKey | null>(null);
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const copyRef = useRef(copy);
  const savedRef = useRef(saved);
  const editingRef = useRef(editing);
  const focusKeyRef = useRef<SiteCopyKey | null>(null);
  copyRef.current = copy;
  savedRef.current = saved;
  editingRef.current = editing;

  function setPreviewEditing(next: boolean) {
    setEditing(next);
    editingRef.current = next;
    if (!next) {
      setActive((current) => {
        if (current) {
          setCopy((values) => ({ ...values, [current]: savedRef.current[current] }));
        }
        return null;
      });
      setMessage("");
    }
    iframeRef.current?.contentWindow?.postMessage(
      { type: "cms-mode", editing: next },
      window.location.origin,
    );
  }

  function dirtyPatch(source = copyRef.current, baseline = savedRef.current): Partial<SiteCopy> {
    const patch: Partial<SiteCopy> = {};
    for (const key of SITE_COPY_KEYS) {
      if (source[key] !== baseline[key]) patch[key] = source[key];
    }
    return patch;
  }

  function refreshPreview(focusKey?: SiteCopyKey | null) {
    const frame = iframeRef.current;
    if (!frame) return;
    focusKeyRef.current = focusKey || null;
    let next = "/";
    try {
      const current = frame.contentWindow?.location?.href || frame.src || "/";
      const url = new URL(current, window.location.origin);
      if (url.origin === window.location.origin && !url.pathname.startsWith("/admin")) {
        url.searchParams.set("_preview", String(Date.now()));
        if (focusKey) url.searchParams.set("_focus", focusKey);
        else url.searchParams.delete("_focus");
        next = `${url.pathname}${url.search}${url.hash}`;
      }
    } catch {
      next = focusKey
        ? `/?_preview=${Date.now()}&_focus=${encodeURIComponent(focusKey)}`
        : `/?_preview=${Date.now()}`;
    }
    frame.src = next;
  }

  function sendPreviewFocus(key: SiteCopyKey) {
    iframeRef.current?.contentWindow?.postMessage(
      { type: "cms-focus", key },
      window.location.origin,
    );
  }

  async function save(patch: Partial<SiteCopy>, reloadFrame = true) {
    setPending(true);
    setMessage("");
    const response = await fetch("/api/admin/copy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setMessage(data.error || "Could not save");
      return false;
    }
    const nextCopy = { ...copyRef.current, ...patch };
    const nextSaved = { ...savedRef.current, ...patch };
    setCopy(nextCopy);
    setSaved(nextSaved);
    copyRef.current = nextCopy;
    savedRef.current = nextSaved;
    setMessage("Saved");
    // Field editor: close the panel and return to that spot in the preview.
    const keys = Object.keys(patch) as SiteCopyKey[];
    const savedField = keys.length === 1 && keys[0] === active ? keys[0] : null;
    if (savedField) setActive(null);
    if (reloadFrame) refreshPreview(savedField);
    return true;
  }

  async function leaveTo(href: string, target: "frame" | "page") {
    const patch = dirtyPatch();
    if (Object.keys(patch).length > 0) {
      const saveFirst = window.confirm("Save your changes before opening this page?");
      if (!saveFirst) return;
      const ok = await save(patch, false);
      if (!ok) return;
    }
    if (target === "page") {
      window.location.href = href;
      return;
    }
    if (iframeRef.current) iframeRef.current.src = href;
  }

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data as {
        type?: string;
        key?: string;
        group?: string;
        href?: string;
        editing?: boolean;
      };
      if (data?.type === "cms-mode" && typeof data.editing === "boolean") {
        setEditing(data.editing);
        editingRef.current = data.editing;
        if (!data.editing) {
          setActive((current) => {
            if (current) {
              setCopy((values) => ({ ...values, [current]: savedRef.current[current] }));
            }
            return null;
          });
          setMessage("");
        }
        return;
      }
      if (data?.type === "cms-nav" && data.href) {
        void leaveTo(data.href, "frame");
        return;
      }
      if (data?.type === "cms-hint" && data.href) {
        if (!editingRef.current) return;
        if (!window.confirm(hintMessage(data.href))) return;
        void leaveTo(data.href, "page");
        return;
      }
      if (data?.type !== "cms-edit" || !data.key || !(data.key in copyRef.current)) return;
      if (!editingRef.current) return;
      const key = data.key as SiteCopyKey;
      if (isImageCopy(key)) {
        setActive(key);
        return;
      }
      if (data.group === "settings" || isSettingsKey(key)) {
        setActive(null);
        document.getElementById(`setting-${key}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        document.getElementById(`setting-${key}`)?.focus();
        return;
      }
      setActive(key);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    function onLeave(event: BeforeUnloadEvent) {
      if (Object.keys(dirtyPatch()).length === 0) return;
      event.preventDefault();
    }
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [copy, saved]);

  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const patch = Object.fromEntries(SETTINGS_KEYS.map((key) => [key, copy[key]])) as Partial<SiteCopy>;
          void save(patch);
        }}
        className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-semibold">Site settings</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Logo, phone, email, and the other details that repeat on every page.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {SETTINGS_KEYS.map((key) =>
            IMAGE_COPY_KEYS.has(key) ? (
              <div key={key} id={`setting-${key}`} className="sm:col-span-2">
                <ImagePickerField
                  label={COPY_LABELS[key]}
                  value={copy[key]}
                  onChange={(value) => setCopy({ ...copy, [key]: value })}
                  placeholder="/images/thruxta-vitals-neon-pulse-logo.png"
                  hint="Click the preview to upload a logo from your computer."
                  previewAlt={copy.brandName || "Logo"}
                />
              </div>
            ) : (
              <label
                key={key}
                className={`text-sm font-medium ${key === "footerBlurb" || key === "address" ? "sm:col-span-2" : ""}`}
              >
                {COPY_LABELS[key]}
                {isMultilineCopy(key) ? (
                  <textarea
                    id={`setting-${key}`}
                    value={copy[key]}
                    maxLength={copyFieldMax(key)}
                    rows={3}
                    onChange={(event) =>
                      setCopy({
                        ...copy,
                        [key]: clampText(event.target.value, copyFieldMax(key)),
                      })
                    }
                    className={fieldClass}
                  />
                ) : (
                  <input
                    id={`setting-${key}`}
                    value={copy[key]}
                    maxLength={copyFieldMax(key)}
                    onChange={(event) =>
                      setCopy({
                        ...copy,
                        [key]: clampText(event.target.value, copyFieldMax(key)),
                      })
                    }
                    className={fieldClass}
                  />
                )}
                <FieldCharCount value={copy[key]} max={copyFieldMax(key)} />
              </label>
            ),
          )}
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            Save settings
          </button>
          {message && !active ? <p className="text-sm text-zinc-600">{message}</p> : null}
        </div>
      </form>

      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          {editing ? (
            <>
              <span className="rounded-full bg-[#c9fa49]/40 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-zinc-800">
                Editor mode
              </span>
              <button
                type="button"
                onClick={() => setPreviewEditing(false)}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold text-zinc-800 soft-press"
              >
                Leave editor
              </button>
              <p className="min-w-0 flex-1 text-sm text-zinc-500 sm:flex-none">
                {active
                  ? "Edit below, then Save. Site links are paused."
                  : "Click outlined text or images in the preview. Site links are paused."}
              </p>
              {!active && message ? (
                <p className="text-sm font-semibold text-emerald-700">{message}</p>
              ) : null}
            </>
          ) : (
            <>
              <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-zinc-600">
                Visitor mode
              </span>
              <button
                type="button"
                onClick={() => setPreviewEditing(true)}
                className="rounded-lg bg-zinc-950 px-4 py-2 text-sm font-semibold text-white soft-press"
              >
                Edit site
              </button>
              <p className="min-w-0 flex-1 text-sm text-zinc-500 sm:flex-none">
                Browse as a visitor. Press Edit site to change copy or images.
              </p>
            </>
          )}
        </div>

        {editing && active ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void save({ [active]: copy[active] });
            }}
            className="mb-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="text-base font-semibold text-zinc-900">{COPY_LABELS[active]}</h2>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setCopy((current) => ({ ...current, [active]: saved[active] }));
                  setActive(null);
                  setMessage("");
                }}
                className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-semibold text-zinc-700 soft-press disabled:opacity-60 sm:hidden"
              >
                Cancel
              </button>
            </div>
            {isImageCopy(active) ? (
              <div className="mt-2">
                <ImagePickerField
                  label={COPY_LABELS[active]}
                  value={copy[active]}
                  onChange={(value) =>
                    setCopy({ ...copy, [active]: clampText(value, copyFieldMax(active)) })
                  }
                  placeholder="/images/your-image.png"
                  hint="Click the preview to upload a new image from your computer."
                  previewAlt={COPY_LABELS[active]}
                />
              </div>
            ) : isMultilineCopy(active) ? (
              <textarea
                value={copy[active]}
                maxLength={copyFieldMax(active)}
                rows={5}
                onChange={(event) =>
                  setCopy({
                    ...copy,
                    [active]: clampText(event.target.value, copyFieldMax(active)),
                  })
                }
                className={fieldClass}
              />
            ) : (
              <input
                value={copy[active]}
                maxLength={copyFieldMax(active)}
                onChange={(event) =>
                  setCopy({
                    ...copy,
                    [active]: clampText(event.target.value, copyFieldMax(active)),
                  })
                }
                className={fieldClass}
              />
            )}
            {!isImageCopy(active) ? (
              <FieldCharCount value={copy[active]} max={copyFieldMax(active)} />
            ) : null}
            <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="submit"
                disabled={pending}
                className="rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
              >
                {pending ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  setCopy((current) => ({ ...current, [active]: saved[active] }));
                  setActive(null);
                  setMessage("");
                }}
                className="hidden rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-semibold text-zinc-700 soft-press disabled:opacity-60 sm:inline-flex"
              >
                Cancel
              </button>
              {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
            </div>
          </form>
        ) : null}

        <iframe
          ref={iframeRef}
          title="Live site"
          src="/"
          onLoad={() => {
            if (!editingRef.current) return;
            iframeRef.current?.contentWindow?.postMessage(
              { type: "cms-mode", editing: true },
              window.location.origin,
            );
            const focusKey = focusKeyRef.current;
            if (focusKey) {
              focusKeyRef.current = null;
              iframeRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
              // Wait a beat for paint after cms-mode outlines apply.
              window.setTimeout(() => sendPreviewFocus(focusKey), 80);
            }
          }}
          className="h-[min(75vh,70dvh)] w-full rounded-xl border border-zinc-200 bg-white shadow-sm sm:h-[75vh]"
        />
      </div>
    </div>
  );
}
