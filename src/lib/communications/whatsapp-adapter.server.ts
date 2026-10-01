import type { CommunicationSendResult } from "./adapters";
import { normalizeWhatsAppRecipient } from "./whatsapp";

type MetaMessagesResponse = {
  messages?: Array<{ id?: string }>;
  error?: { code?: number | string; message?: string };
};

function configuration() {
  const accessToken = process.env["WHATSAPP_ACCESS_TOKEN"];
  const phoneNumberId = process.env["WHATSAPP_PHONE_NUMBER_ID"];
  const apiBaseUrl = process.env["WHATSAPP_API_BASE_URL"]?.replace(/\/$/, "");
  if (!accessToken || !phoneNumberId || !apiBaseUrl) return null;
  return { accessToken, phoneNumberId, apiBaseUrl };
}

export function isWhatsAppServerConfigured(): boolean {
  return configuration() !== null;
}

export async function sendManualWhatsAppText(input: {
  recipient: string;
  body: string;
}): Promise<CommunicationSendResult> {
  const config = configuration();
  if (!config) {
    return {
      status: "provider_not_configured",
      provider: "whatsapp-cloud",
      errorCode: "provider_not_configured",
      errorMessage: "WhatsApp Cloud API environment variables are not configured.",
    };
  }

  const recipient = normalizeWhatsAppRecipient(input.recipient);
  const body = input.body.trim();
  if (!recipient || !body) {
    return {
      status: "failed",
      provider: "whatsapp-cloud",
      errorCode: "invalid_message",
      errorMessage: "A valid WhatsApp recipient and body are required.",
    };
  }

  try {
    const response = await fetch(
      `${config.apiBaseUrl}/${encodeURIComponent(config.phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: recipient,
          type: "text",
          text: { preview_url: false, body },
        }),
      },
    );

    const payload = (await response.json().catch(() => ({}))) as MetaMessagesResponse;
    if (!response.ok) {
      return {
        status: "failed",
        provider: "whatsapp-cloud",
        errorCode: payload.error?.code ? String(payload.error.code) : String(response.status),
        errorMessage: payload.error?.message ?? "WhatsApp provider request failed.",
      };
    }

    const providerMessageId = payload.messages?.[0]?.id;
    return {
      status: "sent",
      provider: "whatsapp-cloud",
      ...(providerMessageId ? { providerMessageId } : {}),
    };
  } catch (error) {
    return {
      status: "failed",
      provider: "whatsapp-cloud",
      errorCode: "network_error",
      errorMessage: error instanceof Error ? error.message : "WhatsApp provider request failed.",
    };
  }
}
