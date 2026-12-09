"use client";

import { useCallback, useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
    onThruxtaTurnstileLoad?: () => void;
  }
}

type Challenge =
  | { provider: "turnstile"; siteKey: string }
  | { provider: "local"; token: string };

export function CaptchaField({
  onToken,
  resetSignal = 0,
}: {
  onToken: (token: string) => void;
  /** Bump to force a fresh challenge (e.g. after failed submit). */
  resetSignal?: number;
}) {
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  const loadChallenge = useCallback(async () => {
    setError("");
    setReady(false);
    onTokenRef.current("");
    try {
      const response = await fetch("/api/captcha/challenge", { credentials: "same-origin" });
      const data = (await response.json()) as Challenge & { error?: string; ok?: boolean };
      if (!response.ok) {
        setError(data.error || "Could not load security check");
        return;
      }
      if (data.provider === "local") {
        onTokenRef.current(data.token);
        setReady(true);
        return;
      }
      await ensureTurnstileScript();
      if (!hostRef.current || !window.turnstile) {
        setError("Could not load security check");
        return;
      }
      if (widgetId.current) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
      hostRef.current.innerHTML = "";
      widgetId.current = window.turnstile.render(hostRef.current, {
        sitekey: data.siteKey,
        callback: (token) => {
          onTokenRef.current(token);
          setReady(true);
        },
        "expired-callback": () => {
          onTokenRef.current("");
          setReady(false);
        },
        "error-callback": () => {
          onTokenRef.current("");
          setError("Security check failed");
          setReady(false);
        },
      });
    } catch {
      setError("Could not load security check");
    }
  }, []);

  useEffect(() => {
    void loadChallenge();
    return () => {
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = null;
      }
    };
  }, [loadChallenge, resetSignal]);

  return (
    <div className="mt-3">
      <div ref={hostRef} />
      {ready && !hostRef.current?.childElementCount ? (
        <p className="text-xs text-zinc-500">Security check ready</p>
      ) : null}
      {error ? (
        <p className="mt-1 text-xs font-medium text-red-600">
          {error}{" "}
          <button type="button" className="underline" onClick={() => void loadChallenge()}>
            Retry
          </button>
        </p>
      ) : null}
    </div>
  );
}

function ensureTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>("script[data-thruxta-turnstile]");
    if (existing) {
      window.onThruxtaTurnstileLoad = () => resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onThruxtaTurnstileLoad";
    script.async = true;
    script.dataset.thruxtaTurnstile = "1";
    window.onThruxtaTurnstileLoad = () => resolve();
    script.onerror = () => reject(new Error("turnstile load failed"));
    document.head.appendChild(script);
  });
}
