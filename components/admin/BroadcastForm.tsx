"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ConfirmDialog, type ConfirmDialogResult } from "@/components/ConfirmDialog";
import { SiteSelect } from "@/components/SiteSelect";
import { firstError, isEmail, minLength, required } from "@/lib/validate";

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-black outline-none ring-[#c9fa49] focus:ring-2";
const errorClass = "mt-1 text-xs font-medium text-red-600";
const selectClass =
  "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-black outline-none ring-[#c9fa49] focus:ring-2";

type Audience = "all" | "customer" | "email";

export type BroadcastCustomer = {
  email: string;
  firstName: string;
};

export function BroadcastForm({ customers }: { customers: BroadcastCustomer[] }) {
  const listId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const [audience, setAudience] = useState<Audience>("all");
  const [selectedEmail, setSelectedEmail] = useState("");
  const [toEmail, setToEmail] = useState("");
  const [query, setQuery] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<{ subject?: string; body?: string; recipient?: string }>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [confirmResult, setConfirmResult] = useState<ConfirmDialogResult | null>(null);

  const count = customers.length;
  const allLabel = count === 1 ? "1 customer" : `${count} customers`;
  const selectedCustomer = customers.find((c) => c.email === selectedEmail);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.email.includes(q) ||
        c.firstName.toLowerCase().includes(q) ||
        `${c.firstName} ${c.email}`.toLowerCase().includes(q),
    );
  }, [customers, query]);

  const recipientSummary =
    audience === "all"
      ? allLabel
      : audience === "customer"
        ? selectedCustomer
          ? `${selectedCustomer.firstName || "Customer"} · ${selectedCustomer.email}`
          : "1 customer"
        : toEmail.trim() || "1 email";

  useEffect(() => {
    if (audience === "customer" && pickerOpen) {
      searchRef.current?.focus();
    }
  }, [audience, pickerOpen]);

  useEffect(() => {
    if (!pickerOpen) return;
    function onPointer(event: MouseEvent) {
      const target = event.target as Node;
      const root = document.getElementById(listId);
      if (root?.contains(target) || searchRef.current?.contains(target)) return;
      setPickerOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [listId, pickerOpen]);

  function validate(): boolean {
    const next: { subject?: string; body?: string; recipient?: string } = {};
    const subjectError = firstError(required(subject, "Subject"), minLength(subject, 4, "Subject"));
    if (subjectError) next.subject = subjectError;
    const bodyError = firstError(required(body, "Message"), minLength(body, 12, "Message"));
    if (bodyError) next.body = bodyError;
    if (audience === "customer" && !selectedEmail) {
      next.recipient = "Search and select a customer";
    }
    if (audience === "email") {
      const email = toEmail.trim();
      if (!email) next.recipient = "Enter an email address";
      else if (!isEmail(email)) next.recipient = "Enter a valid email address";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  function requestSend(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setConfirmResult(null);
    if (!validate()) return;
    setConfirmSend(true);
  }

  function closeConfirm() {
    const wasOk = confirmResult?.ok;
    setConfirmSend(false);
    setConfirmResult(null);
    setPending(false);
    if (wasOk) {
      window.location.href = "/admin/emails";
    }
  }

  async function send() {
    if (pending || confirmResult) return;
    setPending(true);
    setMessage("");
    setConfirmResult(null);
    try {
      const payload =
        audience === "all"
          ? { audience: "all" as const }
          : {
              audience: "one" as const,
              to:
                audience === "customer"
                  ? selectedEmail
                  : toEmail.trim().toLowerCase(),
            };
      const response = await fetch("/api/admin/emails/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim(),
          body: body.trim(),
          ...payload,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        sent?: number;
        queued?: number;
        failed?: number;
        failures?: { email: string; error: string }[];
      };
      if (!response.ok) {
        const detail = data.error || "Could not send the broadcast";
        setMessage(detail);
        setConfirmResult({ ok: false, message: detail });
        return;
      }
      const failed = data.failed ?? 0;
      const sent = data.sent ?? 0;
      const queued = data.queued ?? 0;
      if (failed > 0 && sent + queued === 0) {
        const firstFail = data.failures?.[0];
        const detail =
          firstFail?.error ||
          data.error ||
          `Broadcast failed for ${failed} recipient${failed === 1 ? "" : "s"}.`;
        setMessage(detail);
        setConfirmResult({ ok: false, message: detail });
        return;
      }
      const summary =
        failed > 0
          ? `Sent ${sent}, queued ${queued}, failed ${failed}. Check Emails → Outbox for details.`
          : sent > 0
            ? `Broadcast sent (${sent} delivered).`
            : `Broadcast queued (${queued || 1}). Check Emails → Outbox.`;
      setMessage(summary);
      setConfirmResult({ ok: true, message: summary });
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : "Could not send the broadcast";
      setMessage(detail);
      setConfirmResult({ ok: false, message: detail });
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <form onSubmit={requestSend} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm soft-page-in">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Broadcast</h2>
            <p className="mt-1 text-sm text-zinc-500">
              Send one message to everyone, a searched customer, or any email you add.
            </p>
          </div>
          <p className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-semibold text-zinc-700">
            {audience === "all" ? allLabel : "1 email"}
          </p>
        </div>

        <label className="mt-4 block text-sm font-medium">
          Send to
          <SiteSelect
            value={audience}
            className={selectClass}
            onChange={(value) => {
              const next = value as Audience;
              setAudience(next);
              setPickerOpen(next === "customer");
              setErrors((current) => ({ ...current, recipient: undefined }));
              if (next !== "customer") setQuery("");
              if (next !== "email") setToEmail("");
              if (next !== "customer") setSelectedEmail("");
            }}
            options={[
              { value: "all", label: "All customers" },
              { value: "customer", label: "Search & select customer" },
              { value: "email", label: "Add email" },
            ]}
          />
        </label>

        {audience === "customer" ? (
          <div className="relative mt-3" id={listId}>
            <label className="block text-sm font-medium">
              Customer
              <input
                ref={searchRef}
                value={selectedCustomer && !pickerOpen ? `${selectedCustomer.firstName} · ${selectedCustomer.email}` : query}
                placeholder={count ? "Search by name or email" : "No customers with email yet"}
                disabled={count === 0}
                onFocus={() => {
                  setPickerOpen(true);
                  if (selectedCustomer) setQuery("");
                }}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedEmail("");
                  setPickerOpen(true);
                  setErrors((current) => ({ ...current, recipient: undefined }));
                }}
                className={fieldClass}
                autoComplete="off"
                role="combobox"
                aria-expanded={pickerOpen}
                aria-controls={`${listId}-options`}
              />
            </label>
            {pickerOpen && count > 0 ? (
              <ul
                id={`${listId}-options`}
                role="listbox"
                className="absolute z-[120] mt-1 max-h-56 w-full overflow-auto rounded-lg border border-black/15 bg-white py-1 text-sm text-black shadow-[0_12px_40px_rgba(0,0,0,0.12)]"
              >
                {filtered.length === 0 ? (
                  <li className="px-3 py-2 text-black/45">No matches</li>
                ) : (
                  filtered.map((customer) => {
                    const active = customer.email === selectedEmail;
                    return (
                      <li key={customer.email} role="presentation">
                        <button
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setSelectedEmail(customer.email);
                            setQuery("");
                            setPickerOpen(false);
                            setErrors((current) => ({ ...current, recipient: undefined }));
                          }}
                          className={`block w-full px-3 py-2 text-left ${
                            active ? "bg-[#c9fa49] font-medium" : "hover:bg-[#c9fa49]/40"
                          }`}
                        >
                          <span className="block text-black">
                            {customer.firstName || "Customer"}
                          </span>
                          <span className="block text-xs text-black/55">{customer.email}</span>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            ) : null}
            {errors.recipient ? <p className={errorClass}>{errors.recipient}</p> : null}
          </div>
        ) : null}

        {audience === "email" ? (
          <label className="mt-3 block text-sm font-medium">
            Email address
            <input
              type="email"
              required
              maxLength={200}
              value={toEmail}
              placeholder="customer@email.com"
              onChange={(event) => {
                setToEmail(event.target.value);
                setErrors((current) => ({ ...current, recipient: undefined }));
              }}
              className={fieldClass}
            />
            {errors.recipient ? <p className={errorClass}>{errors.recipient}</p> : null}
          </label>
        ) : null}

        <label className="mt-4 block text-sm font-medium">
          Subject
          <input
            required
            maxLength={160}
            value={subject}
            onChange={(event) => {
              setSubject(event.target.value);
              setErrors((current) => ({ ...current, subject: undefined }));
            }}
            className={fieldClass}
          />
          {errors.subject ? <p className={errorClass}>{errors.subject}</p> : null}
        </label>
        <label className="mt-3 block text-sm font-medium">
          Message
          <textarea
            required
            maxLength={5000}
            rows={6}
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              setErrors((current) => ({ ...current, body: undefined }));
            }}
            className={fieldClass}
          />
          {errors.body ? <p className={errorClass}>{errors.body}</p> : null}
        </label>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending || (audience === "all" && count === 0)}
            className="rounded-lg bg-zinc-950 px-4 py-2.5 text-sm font-semibold text-white soft-press disabled:opacity-60"
          >
            {audience === "all" && count === 0 ? "No customers yet" : "Send broadcast"}
          </button>
          {message ? <p className="text-sm text-zinc-600">{message}</p> : null}
        </div>
      </form>

      <ConfirmDialog
        open={confirmSend}
        title="Send broadcast email?"
        body={`This queues ${audience === "all" ? `email to ${recipientSummary}` : `one email to ${recipientSummary}`}. Make sure the subject and message are ready.`}
        confirmLabel="Send broadcast"
        pending={pending}
        result={confirmResult}
        onCancel={closeConfirm}
        onConfirm={() => void send()}
      />
    </>
  );
}
