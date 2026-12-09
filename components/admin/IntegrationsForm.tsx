"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import { isEmail } from "@/lib/validate";

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900";
const errorClass = "mt-1 text-xs font-medium text-red-600";

type EmailProvider = "brevo" | "zoho";

type FormState = {
  whatsapp_token: string;
  whatsapp_phone_number_id: string;
  email_provider: EmailProvider;
  brevo_api_key: string;
  mail_from: string;
  smtp_host: string;
  smtp_user: string;
  smtp_pass: string;
  admin_notify_email: string;
  cloudinary_cloud_name: string;
  cloudinary_api_key: string;
  cloudinary_api_secret: string;
};

const empty: FormState = {
  whatsapp_token: "",
  whatsapp_phone_number_id: "",
  email_provider: "brevo",
  brevo_api_key: "",
  mail_from: "",
  smtp_host: "",
  smtp_user: "",
  smtp_pass: "",
  admin_notify_email: "",
  cloudinary_cloud_name: "",
  cloudinary_api_key: "",
  cloudinary_api_secret: "",
};

function normalizeProvider(value: unknown): EmailProvider {
  const raw = String(value || "")
    .trim()
    .toLowerCase();
  if (raw === "zoho" || raw === "smtp") return "zoho";
  return "brevo";
}

export function IntegrationsForm() {
  const [form, setForm] = useState<FormState>(empty);
  const [tokenHint, setTokenHint] = useState("");
  const [brevoHint, setBrevoHint] = useState("");
  const [passHint, setPassHint] = useState("");
  const [cloudKeyHint, setCloudKeyHint] = useState("");
  const [cloudSecretHint, setCloudSecretHint] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmSave, setConfirmSave] = useState(false);
  const [confirmResult, setConfirmResult] = useState<ConfirmDialogResult | null>(null);
  const [isLocalHost, setIsLocalHost] = useState(false);

  useEffect(() => {
    const host = window.location.hostname;
    setIsLocalHost(host === "localhost" || host === "127.0.0.1" || host.endsWith(".local"));
  }, []);

  useEffect(() => {
    void fetch("/api/admin/integrations")
      .then((response) => response.json())
      .then((data: { settings?: Record<string, string | boolean> }) => {
        const s = data.settings || {};
        const provider = normalizeProvider(s.email_provider);
        setForm({
          whatsapp_token: "",
          whatsapp_phone_number_id: String(s.whatsapp_phone_number_id || ""),
          email_provider:
            s.email_provider
              ? provider
              : s.brevo_api_key_set
                ? "brevo"
                : s.smtp_host
                  ? "zoho"
                  : "brevo",
          brevo_api_key: "",
          mail_from: String(s.mail_from || ""),
          smtp_host: String(s.smtp_host || ""),
          smtp_user: String(s.smtp_user || ""),
          smtp_pass: "",
          admin_notify_email: String(s.admin_notify_email || ""),
          cloudinary_cloud_name: String(s.cloudinary_cloud_name || ""),
          cloudinary_api_key: "",
          cloudinary_api_secret: "",
        });
        setTokenHint(s.whatsapp_token_set ? String(s.whatsapp_token_hint || "saved") : "");
        setBrevoHint(s.brevo_api_key_set ? String(s.brevo_api_key_hint || "saved") : "");
        setPassHint(s.smtp_pass_set ? String(s.smtp_pass_hint || "saved") : "");
        setCloudKeyHint(
          s.cloudinary_api_key_set ? String(s.cloudinary_api_key_hint || "saved") : "",
        );
        setCloudSecretHint(
          s.cloudinary_api_secret_set ? String(s.cloudinary_api_secret_hint || "saved") : "",
        );
      })
      .catch(() => undefined);
  }, []);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function requestSave(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    setFieldError("");
    if (form.admin_notify_email && !isEmail(form.admin_notify_email)) {
      setFieldError("Enter a valid admin notify email");
      return;
    }
    if (form.mail_from) {
      const angled = form.mail_from.match(/<([^>]+)>/);
      const candidate = (angled?.[1] || form.mail_from).trim();
      if (!isEmail(candidate)) {
        setFieldError("Enter a valid From email");
        return;
      }
    }
    if (form.email_provider === "brevo") {
      if (!form.brevo_api_key && !brevoHint) {
        setFieldError("Paste a Brevo API key, or switch to Zoho");
        return;
      }
      if (!form.mail_from.trim()) {
        setFieldError("From email is required for Brevo (must be a verified sender)");
        return;
      }
    }
    if (form.email_provider === "zoho") {
      if (!form.smtp_host || !form.smtp_user || (!form.smtp_pass && !passHint)) {
        setFieldError("Zoho needs SMTP host, username, and password");
        return;
      }
    }
    if ((form.whatsapp_token || form.whatsapp_phone_number_id) && !form.whatsapp_phone_number_id) {
      setFieldError("Phone number ID is required with WhatsApp");
      return;
    }
    const cloudPartial =
      form.cloudinary_cloud_name || form.cloudinary_api_key || form.cloudinary_api_secret;
    if (
      cloudPartial &&
      (!form.cloudinary_cloud_name ||
        (!form.cloudinary_api_key && !cloudKeyHint) ||
        (!form.cloudinary_api_secret && !cloudSecretHint))
    ) {
      setFieldError("Cloudinary needs cloud name, API key, and API secret");
      return;
    }
    setConfirmResult(null);
    setConfirmSave(true);
  }

  function closeConfirm() {
    setConfirmSave(false);
    setConfirmResult(null);
    setPending(false);
  }

  async function save() {
    if (pending || confirmResult) return;
    setPending(true);
    setError("");
    setMessage("");
    setConfirmResult(null);
    try {
      const payload = {
        ...form,
        smtp_port: form.smtp_host ? "587" : undefined,
      };
      const response = await fetch("/api/admin/integrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        const detail = data.error || "Could not save";
        setError(detail);
        setConfirmResult({ ok: false, message: detail });
        return;
      }
      setForm((prev) => ({
        ...prev,
        whatsapp_token: "",
        brevo_api_key: "",
        smtp_pass: "",
        cloudinary_api_key: "",
        cloudinary_api_secret: "",
      }));
      if (form.whatsapp_token) setTokenHint("••••saved");
      if (form.brevo_api_key) setBrevoHint("••••saved");
      if (form.smtp_pass) setPassHint("••••saved");
      if (form.cloudinary_api_key || cloudKeyHint) setCloudKeyHint("••••saved");
      if (form.cloudinary_api_secret || cloudSecretHint) setCloudSecretHint("••••saved");
      setMessage("Saved");
      setConfirmResult({ ok: true, message: "Integration settings saved." });
    } catch (err) {
      const detail =
        err instanceof Error ? err.message : "Could not save — check your connection and try again";
      setError(detail);
      setConfirmResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  const usingBrevo = form.email_provider === "brevo";

  return (
    <>
    <form onSubmit={requestSave} className="space-y-8 soft-page-in">
      {isLocalHost ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          Local mode: settings save only to your local database. Email/WhatsApp stay held unless{" "}
          <code className="rounded bg-amber-100 px-1">ALLOW_LOCAL_OUTBOUND=1</code>. Cloudinary
          uploads go to folder <code className="rounded bg-amber-100 px-1">thruxta-vitals/local</code>
          , separate from production.
        </p>
      ) : null}
      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold">WhatsApp</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Auto-notifies the shop WhatsApp when an order is placed. Leave the token blank to keep the
          saved one.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium sm:col-span-2">
            Access token
            <input
              type="password"
              autoComplete="off"
              value={form.whatsapp_token}
              onChange={(e) => setField("whatsapp_token", e.target.value)}
              placeholder={tokenHint ? `Saved (${tokenHint})` : "Paste Meta token"}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Phone number ID
            <input
              value={form.whatsapp_phone_number_id}
              onChange={(e) => setField("whatsapp_phone_number_id", e.target.value)}
              className={fieldClass}
            />
          </label>
        </div>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold">Email</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Pick one provider. Both credentials can stay saved; only the active one is used to send.
        </p>

        <div
          className="mt-4 inline-flex rounded-lg border border-zinc-300 bg-zinc-100 p-1"
          role="group"
          aria-label="Email provider"
        >
          <button
            type="button"
            onClick={() => setField("email_provider", "brevo")}
            className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
              usingBrevo ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
            }`}
            aria-pressed={usingBrevo}
          >
            Brevo
          </button>
          <button
            type="button"
            onClick={() => setField("email_provider", "zoho")}
            className={`rounded-md px-4 py-2 text-sm font-semibold transition ${
              !usingBrevo ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900"
            }`}
            aria-pressed={!usingBrevo}
          >
            Zoho SMTP
          </button>
        </div>

        <p className="mt-3 text-sm text-zinc-500">
          {usingBrevo
            ? "Active: Brevo HTTPS API — recommended on Railway."
            : "Active: Zoho SMTP — usually works locally; often times out from Railway."}
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium sm:col-span-2">
            From email
            <input
              type="email"
              value={form.mail_from}
              onChange={(e) => setField("mail_from", e.target.value)}
              placeholder="hello@thruxtavitals.com"
              className={fieldClass}
            />
            <span className="mt-1 block text-xs font-normal text-zinc-500">
              {usingBrevo
                ? "Must be a verified sender in Brevo."
                : "Usually the same as your Zoho mailbox username."}
            </span>
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            Admin notify email
            <input
              type="email"
              value={form.admin_notify_email}
              onChange={(e) => setField("admin_notify_email", e.target.value)}
              placeholder="Where new-order emails go"
              className={fieldClass}
            />
          </label>
        </div>

        {usingBrevo ? (
          <div className="mt-6 border-t border-zinc-100 pt-4">
            <h3 className="text-sm font-semibold text-zinc-900">Brevo</h3>
            <p className="mt-1 text-sm text-zinc-500">
              Create an API key in Brevo → SMTP &amp; API (not the SMTP key).
            </p>
            <label className="mt-4 block text-sm font-medium">
              Brevo API key
              <input
                type="password"
                autoComplete="off"
                value={form.brevo_api_key}
                onChange={(e) => setField("brevo_api_key", e.target.value)}
                placeholder={brevoHint ? `Saved (${brevoHint})` : "xkeysib-…"}
                className={fieldClass}
              />
            </label>
          </div>
        ) : (
          <div className="mt-6 border-t border-zinc-100 pt-4">
            <h3 className="text-sm font-semibold text-zinc-900">Zoho SMTP</h3>
            <p className="mt-1 text-sm text-zinc-500">
              Typical host: <code className="rounded bg-zinc-100 px-1">smtp.zoho.com</code>, port
              587.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium sm:col-span-2">
                SMTP host
                <input
                  value={form.smtp_host}
                  onChange={(e) => setField("smtp_host", e.target.value)}
                  placeholder="smtp.zoho.com"
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium">
                Username
                <input
                  value={form.smtp_user}
                  onChange={(e) => setField("smtp_user", e.target.value)}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm font-medium">
                Password
                <input
                  type="password"
                  autoComplete="new-password"
                  value={form.smtp_pass}
                  onChange={(e) => setField("smtp_pass", e.target.value)}
                  placeholder={passHint ? `Saved (${passHint})` : "SMTP / app password"}
                  className={fieldClass}
                />
              </label>
            </div>
          </div>
        )}

        {!usingBrevo && brevoHint ? (
          <p className="mt-3 text-xs text-zinc-500">Brevo API key is still saved; switch back anytime.</p>
        ) : null}
        {usingBrevo && (form.smtp_host || passHint) ? (
          <p className="mt-3 text-xs text-zinc-500">Zoho SMTP settings are still saved; switch back anytime.</p>
        ) : null}
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold">Cloudinary</h2>
        <p className="mt-1 text-sm text-zinc-500">
          Used when you pick logos or product images in admin. Leave API key or secret blank to keep
          the saved values.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            Cloud name
            <input
              value={form.cloudinary_cloud_name}
              onChange={(e) => setField("cloudinary_cloud_name", e.target.value)}
              placeholder="your-cloud-name"
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-medium">
            API key
            <input
              type="password"
              autoComplete="off"
              value={form.cloudinary_api_key}
              onChange={(e) => setField("cloudinary_api_key", e.target.value)}
              placeholder={cloudKeyHint ? `Saved (${cloudKeyHint})` : "Cloudinary API key"}
              className={fieldClass}
            />
          </label>
          <label className="block text-sm font-medium sm:col-span-2">
            API secret
            <input
              type="password"
              autoComplete="new-password"
              value={form.cloudinary_api_secret}
              onChange={(e) => setField("cloudinary_api_secret", e.target.value)}
              placeholder={cloudSecretHint ? `Saved (${cloudSecretHint})` : "Cloudinary API secret"}
              className={fieldClass}
            />
          </label>
        </div>
      </section>

      {fieldError ? <p className={errorClass}>{fieldError}</p> : null}
      {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      {message ? <p className="text-sm font-medium text-emerald-700">{message}</p> : null}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-[#c9fa49] px-4 py-2.5 text-sm font-semibold text-black soft-press disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save integrations"}
      </button>
    </form>
    <ConfirmDialog
      open={confirmSave}
      title="Save integration settings?"
      body="These values control WhatsApp, email provider, and Cloudinary image uploads."
      confirmLabel="Save integrations"
      pending={pending}
      result={confirmResult}
      onCancel={closeConfirm}
      onConfirm={() => void save()}
    />
    </>
  );
}
