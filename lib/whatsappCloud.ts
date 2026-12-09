import { getAppSetting } from "@/lib/appSettings";
import { errorDetail, logError, logFailure } from "@/lib/logError";
import { shouldSendOutbound } from "@/lib/runtimeEnv";

type SendResult = { sent: boolean; error?: string };

function outboundBlocked(): SendResult | null {
  if (shouldSendOutbound()) return null;
  return {
    sent: false,
    error:
      "Held on local — WhatsApp not sent. Set ALLOW_LOCAL_OUTBOUND=1 to send from this machine.",
  };
}

async function credentials() {
  const token = await getAppSetting("whatsapp_token");
  const phoneNumberId = await getAppSetting("whatsapp_phone_number_id");
  if (!token || !phoneNumberId) return null;
  return { token, phoneNumberId };
}

async function postMessage(
  phoneNumberId: string,
  token: string,
  payload: Record<string, unknown>,
): Promise<SendResult> {
  try {
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(12_000),
      },
    );
    if (!response.ok) {
      const body = (await response.text()).slice(0, 500);
      const detail = logFailure(
        "whatsapp.send",
        `WhatsApp API HTTP ${response.status}: ${body || response.statusText}`,
        { phoneNumberId, type: payload.type },
      );
      return { sent: false, error: detail };
    }
    return { sent: true };
  } catch (error) {
    const message = logError("whatsapp.send", error, {
      phoneNumberId,
      type: payload.type,
    });
    return { sent: false, error: message || errorDetail(error) };
  }
}

/** Sends a text on the WhatsApp Cloud API when credentials exist. */
export async function sendWhatsAppCloud(
  to: string,
  body: string,
): Promise<SendResult> {
  const blocked = outboundBlocked();
  if (blocked) return blocked;

  const auth = await credentials();
  if (!auth) {
    return { sent: false, error: "WhatsApp Cloud API is not configured" };
  }

  const digits = to.replace(/\D/g, "");
  return postMessage(auth.phoneNumberId, auth.token, {
    messaging_product: "whatsapp",
    to: digits,
    type: "text",
    text: { body },
  });
}

/** Sends an approved WhatsApp template when configured. */
export async function sendWhatsAppOrderTemplate(
  to: string,
  params: string[],
): Promise<SendResult> {
  const blocked = outboundBlocked();
  if (blocked) return blocked;

  const auth = await credentials();
  const templateName = await getAppSetting("whatsapp_order_template");
  if (!auth || !templateName) {
    return { sent: false, error: "WhatsApp order template is not configured" };
  }

  const language = (await getAppSetting("whatsapp_order_template_lang")) || "en";
  const digits = to.replace(/\D/g, "");
  return postMessage(auth.phoneNumberId, auth.token, {
    messaging_product: "whatsapp",
    to: digits,
    type: "template",
    template: {
      name: templateName,
      language: { code: language },
      components: [
        {
          type: "body",
          parameters: params.map((text) => ({ type: "text", text })),
        },
      ],
    },
  });
}

export async function notifyShopWhatsApp(
  to: string,
  textBody: string,
  templateParams: string[],
): Promise<SendResult> {
  const templateName = await getAppSetting("whatsapp_order_template");
  if (templateName) {
    const templated = await sendWhatsAppOrderTemplate(to, templateParams);
    if (templated.sent) return templated;
  }
  return sendWhatsAppCloud(to, textBody);
}
