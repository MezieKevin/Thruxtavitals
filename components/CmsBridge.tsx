"use client";

import { useEffect, useRef, useState } from "react";
import { FieldCharCount } from "@/components/admin/FieldCharCount";
import { ImagePickerField } from "@/components/admin/ImagePickerField";
import { clampText, copyFieldMax } from "@/lib/fieldLimits";
import { COPY_LABELS, isImageCopy, isMultilineCopy, type SiteCopyKey } from "@/lib/siteCopy";

function hintMessage(href: string) {
  if (href.includes("/admin/reviews")) {
    return "Reviews are edited on the Reviews page. Go there now?";
  }
  return "Products are edited on the Products page. Go there now?";
}

const MODE_STORAGE_KEY = "thruxta_cms_editing";
const FOCUS_STORAGE_KEY = "thruxta_cms_focus";

function focusCmsField(key: string) {
  const selector = `[data-cms="${CSS.escape(key)}"]`;
  const field =
    document.querySelector<HTMLElement>(selector) ||
    document.getElementById(key);
  if (!field) return;
  field.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
  field.classList.add("cms-focus-flash");
  window.setTimeout(() => field.classList.remove("cms-focus-flash"), 1600);
}

function pageChangeUrl(anchor: HTMLAnchorElement): string | null {
  if (anchor.target === "_blank") return null;
  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/api")) return null;
  if (url.pathname === window.location.pathname) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

function readStoredEditing(): boolean {
  try {
    return sessionStorage.getItem(MODE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeStoredEditing(next: boolean) {
  try {
    sessionStorage.setItem(MODE_STORAGE_KEY, next ? "1" : "0");
  } catch {
    /* ignore private-mode storage failures */
  }
}

export function CmsBridge() {
  const [editing, setEditing] = useState(false);
  const [active, setActive] = useState<SiteCopyKey | null>(null);
  const [value, setValue] = useState("");
  const [savedValue, setSavedValue] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const embedded = typeof window !== "undefined" && window.parent !== window;
  const dirty = active !== null && value !== savedValue;
  const editingRef = useRef(editing);
  const savedValueRef = useRef(savedValue);
  const embeddedRef = useRef(embedded);
  editingRef.current = editing;
  savedValueRef.current = savedValue;
  embeddedRef.current = embedded;

  function broadcastMode(next: boolean) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: "cms-mode", editing: next }, window.location.origin);
    }
  }

  function enterEditing() {
    if (editingRef.current) return;
    setEditing(true);
    editingRef.current = true;
    document.documentElement.dataset.cmsEditing = "1";
    if (!embeddedRef.current) writeStoredEditing(true);
    broadcastMode(true);
  }

  function leaveEditing() {
    setValue(savedValueRef.current);
    setActive(null);
    setMessage("");
    setEditing(false);
    editingRef.current = false;
    delete document.documentElement.dataset.cmsEditing;
    if (!embeddedRef.current) writeStoredEditing(false);
    broadcastMode(false);
  }

  useEffect(() => {
    delete document.documentElement.dataset.cmsEditing;
    // Live site (not the admin iframe): restore visitor/editor choice for this tab.
    // Default is visitor mode so a logged-in admin can shop/use the site normally.
    if (window.parent === window && readStoredEditing()) {
      enterEditing();
    } else {
      writeStoredEditing(false);
    }
  }, []);

  useEffect(() => {
    function onParentMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; editing?: boolean; key?: string };
      if (data?.type === "cms-focus" && data.key) {
        if (!editingRef.current) enterEditing();
        window.requestAnimationFrame(() => focusCmsField(data.key!));
        return;
      }
      if (data?.type !== "cms-mode" || typeof data.editing !== "boolean") return;
      if (data.editing) enterEditing();
      else leaveEditing();
    }
    window.addEventListener("message", onParentMessage);
    return () => window.removeEventListener("message", onParentMessage);
  }, []);

  useEffect(() => {
    // After a live-site save reload, return to the exact field that was edited.
    let key = "";
    try {
      key = sessionStorage.getItem(FOCUS_STORAGE_KEY) || "";
      if (key) sessionStorage.removeItem(FOCUS_STORAGE_KEY);
    } catch {
      key = "";
    }
    if (!key) {
      try {
        key = new URL(window.location.href).searchParams.get("_focus") || "";
      } catch {
        key = "";
      }
    }
    if (!key) return;
    if (!editingRef.current) enterEditing();
    window.setTimeout(() => focusCmsField(key), 120);
  }, []);

  useEffect(() => {
    function editField(field: HTMLElement) {
      const key = field.getAttribute("data-cms");
      if (!key) return;
      if (window.parent !== window) {
        window.parent.postMessage(
          { type: "cms-edit", key, group: field.getAttribute("data-cms-group") || "page" },
          window.location.origin,
        );
        return;
      }
      const stored =
        field.getAttribute("data-cms-value")?.trim() ||
        (field instanceof HTMLImageElement ? field.getAttribute("src")?.trim() || "" : "") ||
        field.textContent?.trim() ||
        "";
      setActive(key as SiteCopyKey);
      setValue(stored);
      setSavedValue(stored);
      setMessage("");
    }

    async function leavePage(href: string) {
      if (dirty) {
        const saveFirst = window.confirm("Save your changes before opening this page?");
        if (!saveFirst) return;
        const ok = await persist(false);
        if (!ok) return;
      }
      window.location.href = href;
    }

    function onClick(event: MouseEvent) {
      const origin = event.target;
      if (!(origin instanceof HTMLElement)) return;
      if (origin.closest("[data-cms-toolbar]")) return;

      const field = origin.closest("[data-cms]");
      const control = origin.closest("a, button");

      if (!editing) {
        if (!(control instanceof HTMLAnchorElement)) return;
        const href = pageChangeUrl(control);
        if (!href) return;
        if (window.parent !== window) {
          event.preventDefault();
          event.stopPropagation();
          window.parent.postMessage({ type: "cms-nav", href }, window.location.origin);
        }
        return;
      }

      if (field instanceof HTMLElement) {
        event.preventDefault();
        event.stopPropagation();
        editField(field);
        return;
      }

      const hint = origin.closest("[data-cms-hint]");
      if (hint instanceof HTMLElement) {
        const hintIsControl =
          control === hint || (control instanceof HTMLElement && control.hasAttribute("data-cms-hint"));
        const nestedControl =
          control instanceof HTMLElement &&
          hint.contains(control) &&
          control !== hint &&
          !control.hasAttribute("data-cms-hint");
        if (!nestedControl || hintIsControl) {
          const href = hint.getAttribute("data-cms-hint") || "";
          if (href) {
            event.preventDefault();
            event.stopPropagation();
            if (window.parent !== window) {
              window.parent.postMessage({ type: "cms-hint", href }, window.location.origin);
            } else if (window.confirm(hintMessage(href))) {
              void leavePage(href);
            }
            return;
          }
        }
      }

      // Editor mode: block normal site clicks so only editable targets respond.
      if (control instanceof HTMLElement || origin.closest("input, textarea, select, label, summary")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [dirty, value, active, editing]);

  useEffect(() => {
    if (embedded || !dirty) return;
    function onLeave(event: BeforeUnloadEvent) {
      event.preventDefault();
    }
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [embedded, dirty]);

  async function persist(reload = true) {
    if (!active) return false;
    setPending(true);
    setMessage("");
    const response = await fetch("/api/admin/copy", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [active]: value }),
    });
    const data = (await response.json()) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setMessage(data.error || "Could not save");
      return false;
    }
    setSavedValue(value.trim());
    setMessage("Saved");
    const savedKey = active;
    window.setTimeout(() => {
      setActive(null);
      if (reload) {
        if (savedKey) {
          try {
            sessionStorage.setItem(FOCUS_STORAGE_KEY, savedKey);
          } catch {
            /* ignore */
          }
        }
        window.location.reload();
      } else if (savedKey) {
        focusCmsField(savedKey);
      }
    }, 450);
    return true;
  }

  async function saveValue() {
    return persist(true);
  }

  return (
    <>
      <style>{`
        html[data-cms-root="1"][data-cms-editing="1"] [data-cms],
        html[data-cms-root="1"][data-cms-editing="1"] [data-cms-hint] {
          outline: 1px dashed #65a30d;
          outline-offset: 3px;
          cursor: pointer;
        }
        .cms-focus-flash {
          outline: 2px solid #c9fa49 !important;
          outline-offset: 4px !important;
          box-shadow: 0 0 0 6px rgba(201, 250, 73, 0.35);
          transition: box-shadow 0.2s ease, outline-color 0.2s ease;
        }
      `}</style>

      {!embedded ? (
        <div
          data-cms-toolbar
          className="fixed bottom-4 left-1/2 z-[80] flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-full border-2 border-black bg-white px-3 py-2 text-black shadow-xl"
        >
          {editing ? (
            <>
              <span className="px-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Editor mode
              </span>
              <button
                type="button"
                onClick={() => leaveEditing()}
                className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-semibold soft-press"
              >
                Leave editor
              </button>
            </>
          ) : (
            <>
              <span className="px-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Visitor mode · admin
              </span>
              <button
                type="button"
                onClick={() => enterEditing()}
                className="rounded-full bg-[#c9fa49] px-4 py-2 text-sm font-semibold text-black soft-press"
              >
                Edit site
              </button>
              <a
                href="/admin"
                className="rounded-full px-3 py-2 text-sm font-semibold text-zinc-700 underline underline-offset-2"
              >
                Admin
              </a>
            </>
          )}
        </div>
      ) : null}

      {!embedded && editing && active ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void saveValue();
          }}
          className="fixed inset-x-3 bottom-[4.75rem] z-[70] max-h-[min(55dvh,28rem)] overflow-y-auto rounded-2xl border-2 border-black bg-white p-4 text-black shadow-xl sm:inset-x-auto sm:bottom-20 sm:right-4 sm:w-[min(22rem,calc(100vw-2rem))]"
        >
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-semibold">{COPY_LABELS[active] ?? "Edit"}</h2>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setValue(savedValue);
                setActive(null);
                setMessage("");
              }}
              className="rounded-full border border-zinc-300 px-3 py-1 text-xs font-semibold soft-press disabled:opacity-60 sm:hidden"
            >
              Cancel
            </button>
          </div>
          {isImageCopy(active) ? (
            <div className="mt-2">
              <ImagePickerField
                label="Upload image"
                value={value}
                onChange={(next) => setValue(clampText(next, copyFieldMax(active)))}
                hint="Click the preview to upload from your computer."
                previewAlt={COPY_LABELS[active]}
              />
            </div>
          ) : isMultilineCopy(active) ? (
            <textarea
              value={value}
              maxLength={copyFieldMax(active)}
              rows={4}
              onChange={(event) => setValue(clampText(event.target.value, copyFieldMax(active)))}
              className="mt-2 w-full rounded-lg border border-black/20 px-3 py-2 text-sm outline-none ring-[#c9fa49] focus:ring-2"
            />
          ) : (
            <input
              value={value}
              maxLength={copyFieldMax(active)}
              onChange={(event) => setValue(clampText(event.target.value, copyFieldMax(active)))}
              className="mt-2 w-full rounded-lg border border-black/20 px-3 py-2 text-sm outline-none ring-[#c9fa49] focus:ring-2"
            />
          )}
          {!isImageCopy(active) ? <FieldCharCount value={value} max={copyFieldMax(active)} /> : null}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={pending}
              className="rounded-full bg-[#c9fa49] px-4 py-2 text-sm font-semibold text-black disabled:opacity-60"
            >
              {pending ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setValue(savedValue);
                setActive(null);
                setMessage("");
              }}
              className="hidden text-sm font-semibold text-black/70 underline underline-offset-2 disabled:opacity-60 sm:inline"
            >
              Cancel
            </button>
            {message ? <p className="text-sm text-black/60">{message}</p> : null}
          </div>
        </form>
      ) : null}
    </>
  );
}
