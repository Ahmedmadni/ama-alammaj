export type WhatsAppWebhookStatus = "sent" | "delivered" | "read" | "failed";

export function normalizeWhatsAppRecipient(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

export function whatsappProviderConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(
    env["WHATSAPP_ACCESS_TOKEN"] &&
      env["WHATSAPP_PHONE_NUMBER_ID"] &&
      env["WHATSAPP_API_BASE_URL"] &&
      env["WHATSAPP_WEBHOOK_VERIFY_TOKEN"] &&
      env["WHATSAPP_APP_SECRET"],
  );
}

export function webhookStatusToDeliveryStatus(
  status: string,
): WhatsAppWebhookStatus | null {
  if (status === "sent" || status === "delivered" || status === "read" || status === "failed") {
    return status;
  }
  return null;
}

export const WHATSAPP_OPT_OUT_KEYWORDS = new Set([
  "stop",
  "unsubscribe",
  "cancel",
  "end",
  "quit",
  "إيقاف",
  "الغاء",
  "إلغاء",
  "توقف",
]);

export function isWhatsAppOptOutText(value: string): boolean {
  return WHATSAPP_OPT_OUT_KEYWORDS.has(value.trim().toLowerCase());
}
