"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { VitalityIcon } from "@/components/VitalityIcon";
import { ADMIN_IDLE_MS } from "@/lib/session";

const LINKS = [
  { href: "/admin", label: "Orders", hint: "Checkouts and delivery" },
  { href: "/admin/products", label: "Products", hint: "Price and stock" },
  { href: "/admin/copy", label: "Site editor", hint: "Live preview and copy" },
  { href: "/admin/reviews", label: "Reviews", hint: "Approve and edit" },
  { href: "/admin/emails", label: "Emails", hint: "Outbox" },
  { href: "/admin/account", label: "Account", hint: "Login, 2FA, integrations" },
];

const SIDEBAR_STORAGE_KEY = "thruxta_admin_sidebar";

function isActive(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === "/admin" || pathname.startsWith("/admin/orders");
  }
  return pathname.startsWith(href);
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden
    >
      {open ? (
        <>
          <path d="M6 6l12 12" />
          <path d="M18 6L6 18" />
        </>
      ) : (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </>
      )}
    </svg>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [pendingLogout, setPendingLogout] = useState(false);
  const lastTouch = useRef(0);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (stored === "0") setSidebarOpen(false);
      else if (stored === "1") setSidebarOpen(true);
      else if (window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
    } catch {
      if (window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarOpen ? "1" : "0");
    } catch {
      /* ignore */
    }
  }, [sidebarOpen, hydrated]);

  useEffect(() => {
    let debounce: ReturnType<typeof setTimeout> | null = null;
    let idleTimer: ReturnType<typeof setTimeout> | null = null;

    function goLogin() {
      window.location.href = "/admin/login";
    }

    function armIdleLogout() {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        void fetch("/api/admin/logout", { method: "POST", credentials: "same-origin" }).finally(
          goLogin,
        );
      }, ADMIN_IDLE_MS);
    }

    function touchSession() {
      const now = Date.now();
      if (now - lastTouch.current < 60_000) {
        armIdleLogout();
        return;
      }
      lastTouch.current = now;
      armIdleLogout();
      void fetch("/api/admin/session/touch", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      }).then((response) => {
        if (response.status === 401) goLogin();
      });
    }

    function onActivity() {
      if (document.visibilityState === "hidden") return;
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(touchSession, 400);
    }

    /** Leaving the tab must not refresh the session; returning re-checks expiry. */
    function onVisibility() {
      if (document.visibilityState !== "visible") return;
      lastTouch.current = 0;
      touchSession();
    }

    const windowEvents: Array<keyof WindowEventMap> = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
    ];
    for (const event of windowEvents) {
      window.addEventListener(event, onActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);
    touchSession();
    return () => {
      if (debounce) clearTimeout(debounce);
      if (idleTimer) clearTimeout(idleTimer);
      for (const event of windowEvents) {
        window.removeEventListener(event, onActivity);
      }
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  async function logout() {
    if (pendingLogout) return;
    setPendingLogout(true);
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) {
        setPendingLogout(false);
        setConfirmLogout(false);
        return;
      }
      window.location.href = "/admin/login";
    } catch {
      setPendingLogout(false);
      setConfirmLogout(false);
    }
  }

  function closeSidebarOnNavigate() {
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
      setSidebarOpen(false);
    }
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {LINKS.map((link) => {
        const active = isActive(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={closeSidebarOnNavigate}
            className={`rounded-lg px-3 py-2.5 soft-press ${
              active ? "bg-[#c9fa49] text-black" : "text-zinc-300 hover:bg-white/5 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-semibold">
              <VitalityIcon
                className={`h-3.5 w-3.5 shrink-0 ${active ? "text-black" : "text-[#c9fa49]"}`}
              />
              {link.label}
            </span>
            <span className={`mt-0.5 block pl-5 text-xs ${active ? "text-black/60" : "text-zinc-500"}`}>
              {link.hint}
            </span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-dvh bg-zinc-100 text-zinc-950">
      {sidebarOpen ? (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-30 bg-black/40 soft-fade-in lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-zinc-950 text-white transition-transform duration-200 ease-out ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4">
          <BrandMark variant="logo" logoClassName="h-8 w-auto" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="inline-flex items-center justify-center rounded-md border border-white/20 p-2 text-white soft-press hover:bg-white/10"
            aria-label="Close sidebar"
          >
            <MenuIcon open />
          </button>
        </div>
        <div className="px-5 py-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-zinc-300">
            <VitalityIcon className="h-4 w-4 text-[#c9fa49]" />
            Admin desk
          </p>
        </div>
        {nav}
        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => setConfirmLogout(true)}
            className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-zinc-300 soft-press hover:bg-white/5 hover:text-white"
          >
            Log out
          </button>
        </div>
      </aside>

      <div
        className={`transition-[padding] duration-200 ease-out ${
          sidebarOpen ? "lg:pl-64" : "lg:pl-0"
        }`}
      >
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white px-4 sm:px-6">
          {!sidebarOpen ? (
            <button
              type="button"
              className="inline-flex items-center justify-center rounded-md border border-zinc-300 p-2 text-zinc-800 soft-press hover:bg-zinc-50"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              aria-expanded={false}
            >
              <MenuIcon open={false} />
            </button>
          ) : null}
          <BrandMark
            variant="lockup"
            iconClassName="h-5 w-5 text-[#c9fa49]"
            className="text-zinc-800"
          />
        </header>
        <div key={pathname} className="px-4 py-6 soft-page-in sm:px-8 sm:py-8">
          {children}
        </div>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        title="Log out?"
        body="You will need your email and password to sign back in."
        confirmLabel="Log out"
        tone="danger"
        pending={pendingLogout}
        onCancel={() => {
          if (!pendingLogout) setConfirmLogout(false);
        }}
        onConfirm={() => void logout()}
      />
    </div>
  );
}
