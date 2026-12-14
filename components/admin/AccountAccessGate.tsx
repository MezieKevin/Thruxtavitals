"use client";

import { useCallback, useEffect, useState } from "react";

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900";

type GateStatus = {
  unlocked: boolean;
  totpReady: boolean;
  emailMasked: string;
};

export function AccountAccessGate({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<GateStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [setupSecret, setSetupSecret] = useState("");
  const [setupQr, setSetupQr] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [setupPending, setSetupPending] = useState(false);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/account/reauth");
      const data = (await response.json().catch(() => ({}))) as GateStatus & {
        error?: string;
        totpRequired?: boolean;
      };
      if (!response.ok) {
        setError(data.error || "Could not check Account access");
        setStatus(null);
        return;
      }
      setStatus({
        unlocked: Boolean(data.unlocked),
        totpReady: Boolean(data.totpReady ?? data.totpRequired),
        emailMasked: data.emailMasked || "",
      });
    } catch {
      setError("Could not check Account access");
      setStatus(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  async function startTotpSetup() {
    if (setupPending) return;
    setSetupPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/account/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setup" }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        secret?: string;
        qrUrl?: string;
      };
      if (!response.ok) {
        setError(data.error || "Could not start authenticator setup");
        return;
      }
      setSetupSecret(data.secret || "");
      setSetupQr(data.qrUrl || "");
    } catch {
      setError("Could not start authenticator setup");
    } finally {
      setSetupPending(false);
    }
  }

  async function enableTotp(event: React.FormEvent) {
    event.preventDefault();
    if (setupPending) return;
    setSetupPending(true);
    setError("");
    try {
      const response = await fetch("/api/admin/account/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "enable",
          secret: setupSecret,
          code: setupCode,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Could not enable authenticator");
        return;
      }
      setSetupSecret("");
      setSetupQr("");
      setSetupCode("");
      setMessage("Authenticator is on. Send an email code, then enter both codes.");
      setStatus((prev) =>
        prev
          ? { ...prev, totpReady: true }
          : { unlocked: false, totpReady: true, emailMasked: "" },
      );
    } catch {
      setError("Could not enable authenticator");
    } finally {
      setSetupPending(false);
    }
  }

  async function sendOtp() {
    if (sending) return;
    setSending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/account/reauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send-otp" }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        emailMasked?: string;
        totpReady?: boolean;
        channel?: "terminal" | "email";
      };
      if (!response.ok) {
        setError(data.error || "Could not send email code");
        if (data.totpReady === false) {
          setStatus((prev) =>
            prev
              ? { ...prev, totpReady: false }
              : { unlocked: false, totpReady: false, emailMasked: "" },
          );
        }
        return;
      }
      setOtpSent(true);
      setStatus((prev) =>
        prev
          ? {
              ...prev,
              totpReady: data.totpReady !== false,
              emailMasked: data.emailMasked || prev.emailMasked,
            }
          : {
              unlocked: false,
              totpReady: data.totpReady !== false,
              emailMasked: data.emailMasked || "",
            },
      );
      if (data.channel === "terminal") {
        setMessage(
          "Email code printed in the local server terminal. Enter it with your authenticator code.",
        );
      } else {
        setMessage(
          data.emailMasked
            ? `Code sent to ${data.emailMasked}. Enter it with your authenticator code.`
            : "Code sent to your admin email. Enter it with your authenticator code.",
        );
      }
    } catch {
      setError("Could not send email code");
    } finally {
      setSending(false);
    }
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (verifying) return;
    setVerifying(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/account/reauth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify",
          totpCode,
          emailCode,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        totpReady?: boolean;
      };
      if (!response.ok) {
        setError(data.error || "Verification failed");
        if (data.totpReady === false) {
          setStatus((prev) =>
            prev
              ? { ...prev, totpReady: false }
              : { unlocked: false, totpReady: false, emailMasked: "" },
          );
        }
        return;
      }
      setTotpCode("");
      setEmailCode("");
      setOtpSent(false);
      setStatus((prev) =>
        prev
          ? { ...prev, unlocked: true }
          : { unlocked: true, totpReady: true, emailMasked: "" },
      );
    } catch {
      setError("Verification failed");
    } finally {
      setVerifying(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-500">
        Checking Account access…
      </div>
    );
  }

  if (status?.unlocked) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold tracking-tight text-zinc-950">Verify to open Account</h1>
      <p className="mt-2 text-sm text-zinc-500">
        Enter your authenticator code and email code together
        {status?.emailMasked ? ` (${status.emailMasked})` : ""}. Both must match before settings
        open.
      </p>

      {status && !status.totpReady ? (
        <div className="mt-5 space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-950">
            Two-step verification must be on first. Scan the QR, then continue with email + app
            codes.
          </p>
          {!setupSecret ? (
            <button
              type="button"
              onClick={() => void startTotpSetup()}
              disabled={setupPending}
              className="rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {setupPending ? "Starting…" : "Set up authenticator"}
            </button>
          ) : (
            <form onSubmit={enableTotp} className="space-y-3">
              {setupQr ? (
                <img src={setupQr} alt="Authenticator QR code" className="mx-auto h-40 w-40" />
              ) : null}
              <p className="break-all text-xs text-zinc-600">Secret: {setupSecret}</p>
              <label className="block text-sm font-medium text-zinc-800">
                App code to confirm setup
                <input
                  className={fieldClass}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={setupCode}
                  onChange={(event) => setSetupCode(event.target.value)}
                  required
                  maxLength={8}
                />
              </label>
              <button
                type="submit"
                disabled={setupPending}
                className="rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
              >
                {setupPending ? "Enabling…" : "Enable authenticator"}
              </button>
            </form>
          )}
        </div>
      ) : null}

      <div className="mt-5">
        <button
          type="button"
          onClick={() => void sendOtp()}
          disabled={sending || status?.totpReady === false}
          className="rounded-lg bg-zinc-950 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {sending ? "Sending…" : otpSent ? "Resend email code" : "Send email code"}
        </button>
      </div>

      <form onSubmit={verify} className="mt-5 space-y-4">
        <label className="block text-sm font-medium text-zinc-800">
          Email verification code
          <input
            className={fieldClass}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={emailCode}
            onChange={(event) => setEmailCode(event.target.value)}
            placeholder="6-digit email code"
            maxLength={8}
            required
          />
        </label>

        <label className="block text-sm font-medium text-zinc-800">
          Authenticator code
          <input
            className={fieldClass}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={totpCode}
            onChange={(event) => setTotpCode(event.target.value)}
            placeholder="6-digit app code"
            maxLength={8}
            required
          />
        </label>

        {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
        {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}

        <button
          type="submit"
          disabled={verifying || !otpSent || status?.totpReady === false}
          className="w-full rounded-lg bg-[var(--brand-lime)] px-4 py-2.5 text-sm font-semibold text-zinc-950 disabled:opacity-60"
        >
          {verifying ? "Verifying…" : "Unlock Account settings"}
        </button>
      </form>
    </div>
  );
}
