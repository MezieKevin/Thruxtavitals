/** Pull a useful, non-generic detail string from thrown values (incl. Nodemailer). */
export function errorDetail(error: unknown): string {
  if (error == null) return "Unknown error";
  if (typeof error === "string") {
    const trimmed = error.trim();
    return trimmed || "Unknown error";
  }
  if (error instanceof Error) {
    const extra = error as Error & {
      code?: string | number;
      errno?: string | number;
      syscall?: string;
      address?: string;
      port?: string | number;
      response?: string;
      responseCode?: number;
      command?: string;
      responseMessage?: string;
    };
    const parts: string[] = [];
    if (error.message.trim()) parts.push(error.message.trim());
    if (extra.code != null && String(extra.code)) parts.push(`code=${extra.code}`);
    if (extra.responseCode != null) parts.push(`smtp=${extra.responseCode}`);
    if (extra.command) parts.push(`command=${extra.command}`);
    if (extra.syscall) parts.push(`syscall=${extra.syscall}`);
    if (extra.errno != null) parts.push(`errno=${extra.errno}`);
    if (extra.address) parts.push(`address=${extra.address}`);
    if (extra.port != null) parts.push(`port=${extra.port}`);
    const smtpBody = (extra.response || extra.responseMessage || "").trim();
    if (smtpBody) parts.push(smtpBody.slice(0, 400));
    return parts.join(" · ") || error.name || "Error";
  }
  try {
    return JSON.stringify(error).slice(0, 500);
  } catch {
    return "Unknown error";
  }
}

/**
 * Always log failures with a scope tag and concrete detail (Railway/Vercel logs).
 * Returns the detail string for storing on records or returning to admin UI.
 */
export function logError(
  scope: string,
  error: unknown,
  meta?: Record<string, unknown>,
): string {
  const detail = errorDetail(error);
  const metaStr =
    meta && Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";
  console.error(`[${scope}] ${detail}${metaStr}`);
  if (error instanceof Error && error.stack) {
    console.error(error.stack);
  }
  return detail;
}

/** Log a known failure that was not thrown (API returned false, status failed, etc.). */
export function logFailure(
  scope: string,
  detail: string,
  meta?: Record<string, unknown>,
): string {
  const text = detail.trim() || "Unknown failure";
  const metaStr =
    meta && Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";
  console.error(`[${scope}] ${text}${metaStr}`);
  return text;
}
