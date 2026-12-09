"use client";

import Image from "next/image";
import { useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { CaptchaField } from "@/components/CaptchaField";
import { ApiError, apiSend } from "@/lib/apiClient";
import { BRAND_LOGO_WHITE_SRC } from "@/lib/brand";
import { isEmail, required } from "@/lib/validate";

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

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"password" | "2fa">("password");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaReset, setCaptchaReset] = useState(0);

  async function onPasswordSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    const emailError = required(email, "Email");
    if (emailError || !isEmail(email)) {
      setError(emailError || "Enter a valid email");
      return;
    }
    if (!password.trim()) {
      setError("Password is required");
      return;
    }
    if (!captchaToken) {
      setError("Complete the security check");
      return;
    }
    setPending(true);
    setError("");
    try {
      const data = await apiSend<{
        error?: string;
        requires2fa?: boolean;
        requiresSetup?: boolean;
      }>("/api/admin/login", {
        method: "POST",
        body: { email, password, captchaToken },
        dedupeKey: "admin:login",
      });
      if (data.requiresSetup) {
        window.location.href = "/admin/setup";
        return;
      }
      if (data.requires2fa) {
        setStep("2fa");
        setPending(false);
        return;
      }
      window.location.href = "/admin";
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in");
      setCaptchaToken("");
      setCaptchaReset((n) => n + 1);
      setPending(false);
    }
  }

  async function onCodeSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (pending) return;
    if (code.length !== 6) {
      setError("Enter the 6-digit authenticator code");
      return;
    }
    setPending(true);
    setError("");
    try {
      const data = await apiSend<{ requiresSetup?: boolean }>("/api/admin/login/2fa", {
        method: "POST",
        body: { code },
        dedupeKey: "admin:login:2fa",
      });
      window.location.href = data.requiresSetup ? "/admin/setup" : "/admin";
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not verify the code");
      setPending(false);
    }
  }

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

        {step === "password" ? (
          <form
            onSubmit={onPasswordSubmit}
            className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-200 bg-white/95 p-8 shadow-sm backdrop-blur-sm soft-pop-in"
          >
            <div className="lg:hidden">
              <BrandMark variant="logo" logoClassName="h-10 w-auto" />
            </div>
            <h2 className="mt-4 text-2xl font-semibold text-zinc-950 lg:mt-0">Sign in</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Sign in with your staff email and password. Do not share your credentials with anyone.
            </p>
            <label className="mt-6 block text-sm font-medium text-zinc-800">
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none ring-[#c9fa49] focus:ring-2"
                autoComplete="username"
              />
            </label>
            <label className="mt-4 block text-sm font-medium text-zinc-800">
              Password
              <input
                type="password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none ring-[#c9fa49] focus:ring-2"
                autoComplete="current-password"
              />
            </label>
            <CaptchaField onToken={setCaptchaToken} resetSignal={captchaReset} />
            {error ? <p className="mt-4 text-sm font-medium text-red-600">{error}</p> : null}
            <button
              type="submit"
              disabled={pending || !captchaToken}
              className="mt-6 w-full rounded-lg bg-zinc-950 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
            >
              {pending ? "Signing in…" : "Continue"}
            </button>
          </form>
        ) : (
          <form
            onSubmit={onCodeSubmit}
            className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-200 bg-white/95 p-8 shadow-sm backdrop-blur-sm soft-pop-in"
          >
            <h2 className="text-2xl font-semibold text-zinc-950">Two-step verification</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Enter the 6-digit code from your authenticator app.
            </p>
            <label className="mt-6 block text-sm font-medium text-zinc-800">
              Authentication code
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
            {error ? <p className="mt-4 text-sm font-medium text-red-600">{error}</p> : null}
            <button
              type="submit"
              disabled={pending || code.length !== 6}
              className="mt-6 w-full rounded-lg bg-zinc-950 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
            >
              {pending ? "Checking…" : "Verify and sign in"}
            </button>
            <button
              type="button"
              className="mt-3 w-full text-sm font-medium text-zinc-600 underline"
              onClick={() => {
                setStep("password");
                setCode("");
                setError("");
              }}
            >
              Back to email and password
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
