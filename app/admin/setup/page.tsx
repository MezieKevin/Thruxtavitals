"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ApiError, apiGet, apiSend } from "@/lib/apiClient";
import { BRAND_LOGO_WHITE_SRC } from "@/lib/brand";

const LOGIN_IMAGE = "/images/thruxta.png";

const SHOOTING_STARS = [
  { top: "12%", delay: "0s", duration: "4.2s", left: "18%" },
  { top: "28%", delay: "1.1s", duration: "3.6s", left: "42%" },
  { top: "46%", delay: "0.4s", duration: "5s", left: "8%" },
  { top: "58%", delay: "2.2s", duration: "3.8s", left: "55%" },
  { top: "72%", delay: "1.6s", duration: "4.5s", left: "30%" },
  { top: "22%", delay: "3s", duration: "4s", left: "70%" },
  { top: "80%", delay: "0.8s", duration: "3.4s", left: "62%" },
];

type SetupStatus = {
  email?: string;
  passwordDone?: boolean;
  totpEnabled?: boolean;
};

export default function AdminSetupPage() {
  const [status, setStatus] = useState<SetupStatus | null>(null);
  const [step, setStep] = useState<"password" | "totp">("password");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [secret, setSecret] = useState("");
  const [qrUrl, setQrUrl] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [loading, setLoading] = useState(true);

  async function startTotp() {
    const data = await apiSend<{ secret?: string; qrUrl?: string; error?: string }>(
      "/api/admin/setup",
      {
        method: "POST",
        body: { action: "totp-setup" },
        dedupeKey: "admin:setup:totp",
      },
    );
    setSecret(data.secret || "");
    setQrUrl(data.qrUrl || "");
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiGet<SetupStatus & { onboardingComplete?: boolean }>(
          "/api/admin/setup",
        );
        if (cancelled) return;
        if (data.onboardingComplete) {
          window.location.href = "/admin";
          return;
        }
        setStatus(data);
        if (data.passwordDone) {
          setStep("totp");
          if (!data.totpEnabled) await startTotp();
        } else {
          setStep("password");
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Could not load setup");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onPasswordSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match");
      return;
    }
    setPending(true);
    setError("");
    try {
      await apiSend("/api/admin/setup", {
        method: "POST",
        body: { action: "password", currentPassword, newPassword },
        dedupeKey: "admin:setup:password",
      });
      setStatus((prev) => ({ ...prev, passwordDone: true }));
      setStep("totp");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await startTotp();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not update password");
    } finally {
      setPending(false);
    }
  }

  async function onTotpSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (code.length !== 6) {
      setError("Enter the 6-digit authenticator code");
      return;
    }
    setPending(true);
    setError("");
    try {
      await apiSend("/api/admin/setup", {
        method: "POST",
        body: { action: "totp-enable", secret, code },
        dedupeKey: "admin:setup:enable",
      });
      window.location.href = "/admin";
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not enable two-step verification");
      setPending(false);
    }
  }

  const formCard = (
    <div className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-200 bg-white/95 p-8 shadow-sm backdrop-blur-sm soft-pop-in">
      <h1 className="text-2xl font-semibold text-zinc-950">Secure your admin desk</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Change the default password, then turn on two-step verification before you continue.
      </p>

      <ol className="mt-5 flex gap-2 text-xs font-semibold uppercase tracking-wide">
        <li
          className={`rounded-full px-3 py-1 ${
            step === "password" ? "bg-zinc-950 text-white" : "bg-[#c9fa49] text-black"
          }`}
        >
          1. Password
        </li>
        <li
          className={`rounded-full px-3 py-1 ${
            step === "totp" ? "bg-zinc-950 text-white" : "bg-zinc-100 text-zinc-500"
          }`}
        >
          2. Two-factor
        </li>
      </ol>

      {loading ? (
        <p className="mt-6 text-sm text-zinc-500">Loading setup…</p>
      ) : step === "password" ? (
        <form onSubmit={onPasswordSubmit} className="mt-6 space-y-4">
          <p className="text-sm text-zinc-600">
            Signed in as <span className="font-medium text-zinc-900">{status?.email}</span>
          </p>
          <label className="block text-sm font-medium text-zinc-800">
            Current (default) password
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none ring-[#c9fa49] focus:ring-2"
              autoComplete="current-password"
            />
          </label>
          <label className="block text-sm font-medium text-zinc-800">
            New password
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none ring-[#c9fa49] focus:ring-2"
              autoComplete="new-password"
            />
          </label>
          <label className="block text-sm font-medium text-zinc-800">
            Confirm new password
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none ring-[#c9fa49] focus:ring-2"
              autoComplete="new-password"
            />
          </label>
          {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-zinc-950 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save password and continue"}
          </button>
        </form>
      ) : (
        <form onSubmit={onTotpSubmit} className="mt-6 space-y-4">
          <p className="text-sm text-zinc-600">
            Scan this QR code with Google Authenticator, Authy, or a similar app.
          </p>
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrUrl}
              alt="Authenticator QR code"
              className="mx-auto h-44 w-44 rounded-lg border border-zinc-200 bg-white"
            />
          ) : (
            <p className="text-sm text-zinc-500">Preparing authenticator…</p>
          )}
          {secret ? (
            <p className="break-all rounded-lg bg-zinc-50 px-3 py-2 font-mono text-xs text-zinc-700">
              {secret}
            </p>
          ) : null}
          <label className="block text-sm font-medium text-zinc-800">
            6-digit code
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              required
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tracking-[0.3em] outline-none ring-[#c9fa49] focus:ring-2"
              autoComplete="one-time-code"
              autoFocus
            />
          </label>
          {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
          <button
            type="submit"
            disabled={pending || code.length !== 6 || !secret}
            className="w-full rounded-lg bg-zinc-950 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
          >
            {pending ? "Verifying…" : "Enable two-factor and enter admin"}
          </button>
        </form>
      )}
    </div>
  );

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="admin-login-stage relative hidden overflow-hidden text-white lg:flex lg:flex-col lg:justify-between">
        <div className="admin-login-aurora pointer-events-none absolute inset-0" aria-hidden />
        <div className="admin-login-grid pointer-events-none absolute inset-0" aria-hidden />
        {SHOOTING_STARS.map((star, index) => (
          <span
            key={index}
            className="admin-shooting-star pointer-events-none absolute"
            style={{
              top: star.top,
              left: star.left,
              animationDelay: star.delay,
              animationDuration: star.duration,
            }}
            aria-hidden
          />
        ))}
        <div
          className="admin-login-pulse pointer-events-none absolute -right-16 top-1/4 h-72 w-72 rounded-full bg-[#c9fa49]/15 blur-3xl"
          aria-hidden
        />
        <div
          className="admin-login-pulse-slow pointer-events-none absolute bottom-10 left-10 h-56 w-56 rounded-full bg-[#c9fa49]/10 blur-3xl"
          aria-hidden
        />

        <div className="relative z-10 px-10 pt-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_LOGO_WHITE_SRC}
            alt="Thruxta Vitals"
            width={220}
            height={72}
            className="h-14 w-auto object-contain"
          />
          <h1 className="mt-10 max-w-md text-4xl font-semibold tracking-tight text-white">
            Manage Thruxta Vitals with full control.
          </h1>
          <p className="mt-4 max-w-md text-base leading-relaxed text-zinc-300">
            Run orders, inventory, reviews, and customer outreach from one private
            command desk built for the brand.
          </p>
        </div>

        <div className="relative z-10 px-10 pb-12">
          <div className="flex max-w-md flex-wrap gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#c9fa49]/90">
            <span className="rounded-full border border-[#c9fa49]/35 bg-black/30 px-3 py-1">Orders</span>
            <span className="rounded-full border border-[#c9fa49]/35 bg-black/30 px-3 py-1">Stock</span>
            <span className="rounded-full border border-[#c9fa49]/35 bg-black/30 px-3 py-1">Outreach</span>
          </div>
          <p className="mt-5 max-w-sm text-sm text-zinc-400">Staff only access.</p>
        </div>
      </div>

      <div className="relative flex items-center justify-center overflow-hidden px-4 py-16">
        <div className="absolute inset-0" aria-hidden>
          <Image
            src={LOGIN_IMAGE}
            alt=""
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-[center_20%] sm:object-[center_28%] lg:object-center"
          />
          <div className="absolute inset-0 bg-black/25 lg:bg-black/15" />
          <div className="admin-login-form-glow absolute -right-20 top-10 h-64 w-64 rounded-full bg-[#c9fa49]/20 blur-3xl" />
          <div className="admin-login-form-glow-slow absolute -left-16 bottom-8 h-52 w-52 rounded-full bg-[#c9fa49]/12 blur-3xl" />
          {SHOOTING_STARS.slice(0, 4).map((star, index) => (
            <span
              key={`form-star-${index}`}
              className="admin-shooting-star admin-shooting-star--soft absolute"
              style={{
                top: star.top,
                left: star.left,
                animationDelay: star.delay,
                animationDuration: star.duration,
              }}
            />
          ))}
        </div>
        {formCard}
      </div>
    </div>
  );
}
