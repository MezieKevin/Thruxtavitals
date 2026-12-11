"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import { firstError, isEmail, minLength, required } from "@/lib/validate";

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900";
const errorClass = "mt-1 text-xs font-medium text-red-600";

export function AccountForm() {
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [setupSecret, setSetupSecret] = useState("");
  const [setupQr, setSetupQr] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmResult, setConfirmResult] = useState<ConfirmDialogResult | null>(null);

  useEffect(() => {
    void fetch("/api/admin/account")
      .then((response) => response.json())
      .then((data: { email?: string; totpEnabled?: boolean }) => {
        if (data.email) setEmail(data.email);
        setTotpEnabled(Boolean(data.totpEnabled));
      })
      .catch(() => undefined);
  }, []);

  function validateAccount(): boolean {
    const next: typeof fieldErrors = {};
    const emailError = firstError(
      required(email, "Admin email"),
      isEmail(email) ? null : "Enter a valid email",
    );
    if (emailError) next.email = emailError;
    const passwordError = required(currentPassword, "Current password");
    if (passwordError) next.currentPassword = passwordError;
    if (newPassword) {
      const newPasswordError = minLength(newPassword, 8, "New password");
      if (newPasswordError) next.newPassword = newPasswordError;
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  function requestSaveAccount(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setConfirmResult(null);
    if (!validateAccount()) return;
    setConfirmSave(true);
  }

  function closeConfirm() {
    setConfirmSave(false);
    setConfirmResult(null);
    setPending(false);
  }

  async function saveAccount() {
    if (pending || confirmResult) return;
    setPending(true);
    setError("");
    setMessage("");
    setConfirmResult(null);
    try {
      const response = await fetch("/api/admin/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          currentPassword,
          newPassword: newPassword || undefined,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        email?: string;
      };
      if (!response.ok) {
        const detail = data.error || "Could not save";
        setError(detail);
        setConfirmResult({ ok: false, message: detail });
        return;
      }
      setEmail(data.email || email);
      setCurrentPassword("");
      setNewPassword("");
      const detail = newPassword ? "Email and password updated." : "Email updated.";
      setMessage(detail);
      setConfirmResult({ ok: true, message: detail });
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Could not save";
      setError(detail);
      setConfirmResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  async function start2fa() {
    setPending(true);
    setError("");
    setMessage("");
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
        setError(data.error || "Could not start setup");
        return;
      }
      setSetupSecret(data.secret || "");
      setSetupQr(data.qrUrl || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start setup");
    } finally {
      setPending(false);
    }
  }

  async function enable2fa(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/account/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "enable", secret: setupSecret, code: setupCode }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        totpEnabled?: boolean;
      };
      if (!response.ok) {
        setError(data.error || "Could not turn on two-step verification");
        return;
      }
      setTotpEnabled(true);
      setSetupSecret("");
      setSetupQr("");
      setSetupCode("");
      setMessage("Two-step verification is on.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not turn on two-step verification");
    } finally {
      setPending(false);
    }
  }

  async function disable2fa(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/account/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "disable",
          password: disablePassword,
          code: disableCode,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        totpEnabled?: boolean;
      };
      if (!response.ok) {
        setError(data.error || "Could not turn off two-step verification");
        return;
      }
      setTotpEnabled(false);
      setDisablePassword("");
      setDisableCode("");
      setMessage("Two-step verification is off.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not turn off two-step verification");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6 soft-page-in">
      <form onSubmit={requestSaveAccount} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Email and password</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Change the admin sign-in details. Current password is required. Updating the email also
          routes new-order and security alert emails to that address.
        </p>
        <label className="mt-4 block text-sm font-medium">
          Admin email
          <input
            type="email"
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setFieldErrors((current) => ({ ...current, email: undefined }));
            }}
            className={fieldClass}
          />
          {fieldErrors.email ? <p className={errorClass}>{fieldErrors.email}</p> : null}
        </label>
        <label className="mt-3 block text-sm font-medium">
          Current password
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value);
              setFieldErrors((current) => ({ ...current, currentPassword: undefined }));
            }}
            className={fieldClass}
            autoComplete="current-password"
          />
          {fieldErrors.currentPassword ? (
            <p className={errorClass}>{fieldErrors.currentPassword}</p>
          ) : null}
        </label>
        <label className="mt-3 block text-sm font-medium">
          New password{" "}
          <span className="font-normal text-zinc-500">(leave blank to keep the current one)</span>
          <input
            type="password"
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              setFieldErrors((current) => ({ ...current, newPassword: undefined }));
            }}
            className={fieldClass}
            autoComplete="new-password"
            minLength={8}
          />
          {fieldErrors.newPassword ? <p className={errorClass}>{fieldErrors.newPassword}</p> : null}
        </label>
        <button
          type="submit"
          disabled={pending}
          className="mt-4 rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
        >
          Save account
        </button>
      </form>

      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Two-step verification</h2>
        <p className="mt-1 text-sm text-zinc-500">
          After your password, sign-in asks for a code from an authenticator app (Google Authenticator,
          Authy, or similar).
        </p>
        <p className="mt-3 text-sm font-medium">
          Status: {totpEnabled ? "On" : "Off"}
        </p>

        {!totpEnabled && !setupSecret ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => void start2fa()}
            className="mt-4 rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            Set up two-step verification
          </button>
        ) : null}

        {!totpEnabled && setupSecret ? (
          <form onSubmit={enable2fa} className="mt-4 space-y-3">
            <p className="text-sm text-zinc-600">
              Scan this QR code in your authenticator app, or enter the key manually.
            </p>
            {setupQr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={setupQr} alt="Authenticator QR code" className="h-44 w-44 rounded-lg border border-zinc-200" />
            ) : null}
            <p className="break-all rounded-lg bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-800">
              {setupSecret}
            </p>
            <label className="block text-sm font-medium">
              Enter the 6-digit code to confirm
              <input
                inputMode="numeric"
                required
                maxLength={6}
                value={setupCode}
                onChange={(event) => setSetupCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                className={fieldClass}
              />
            </label>
            <button
              type="submit"
              disabled={pending || setupCode.length !== 6}
              className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-black disabled:opacity-60"
            >
              Turn on two-step verification
            </button>
          </form>
        ) : null}

        {totpEnabled ? (
          <form onSubmit={disable2fa} className="mt-4 space-y-3">
            <p className="text-sm text-zinc-600">
              Turn it off with your password and a current authenticator code.
            </p>
            <label className="block text-sm font-medium">
              Current password
              <input
                type="password"
                required
                value={disablePassword}
                onChange={(event) => setDisablePassword(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="block text-sm font-medium">
              Authenticator code
              <input
                inputMode="numeric"
                required
                maxLength={6}
                value={disableCode}
                onChange={(event) => setDisableCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                className={fieldClass}
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg border border-red-600 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-60"
            >
              Turn off two-step verification
            </button>
          </form>
        ) : null}
      </div>

      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      {message ? <p className="text-sm font-medium text-zinc-700">{message}</p> : null}

      <ConfirmDialog
        open={confirmSave}
        title="Save account changes?"
        body={
          newPassword
            ? "This updates the admin email and password used to sign in."
            : "This updates the admin email used to sign in."
        }
        confirmLabel="Save account"
        pending={pending}
        result={confirmResult}
        onCancel={closeConfirm}
        onConfirm={() => void saveAccount()}
      />
    </div>
  );
}
