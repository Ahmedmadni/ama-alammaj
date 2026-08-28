import { EmailAPIError, sendLovableEmail } from "@lovable.dev/email-js";

/**
 * Server-only adapter for Lovable Cloud "App emails".
 * Mechanism: `sendLovableEmail` from `@lovable.dev/email-js`, authenticated with
 * the server-side LOVABLE_API_KEY. No third-party provider, no client usage.
 */

const SITE_NAME = "AMA Business Solutions";
// Verified delegated sender subdomain (used for API lookup).
const SENDER_DOMAIN = "notify.amaalammaj.com";
// Visible From domain.
const FROM_DOMAIN = "amaalammaj.com";
const FROM_ADDRESS = `${SITE_NAME} <noreply@${FROM_DOMAIN}>`;

export interface SendAppEmailInput {
  to: string;
  subject: string;
  html: string;
  /** Plain-text alternative; derived from html when omitted. */
  text?: string;
  replyTo?: string;
  /** Short label for the email logs, e.g. "service-request-confirmation". */
  label?: string;
  /** Dedupes retries of the same logical send. */
  idempotencyKey?: string;
}

export type SendAppEmailResult =
  | { sent: true; messageId?: string; status?: string }
  | { sent: false; reason: "recipient_suppressed" }
  | { sent: false; reason: "error"; code?: string; status?: number; message: string };

function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function sendAppEmail(input: SendAppEmailInput): Promise<SendAppEmailResult> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("LOVABLE_API_KEY is not configured");
  if (!input.to) throw new Error("Recipient email is required");

  try {
    const response = await sendLovableEmail(
      {
        to: input.to,
        from: FROM_ADDRESS,
        sender_domain: SENDER_DOMAIN,
        subject: input.subject,
        html: input.html,
        text: input.text || htmlToText(input.html),
        purpose: "transactional",
        ...(input.label ? { label: input.label } : {}),
        ...(input.replyTo ? { reply_to: input.replyTo } : {}),
        idempotency_key: input.idempotencyKey || crypto.randomUUID(),
      },
      { apiKey, sendUrl: process.env["LOVABLE_SEND_URL"] },
    );

    return {
      sent: true,
      ...(response?.message_id ? { messageId: response.message_id } : {}),
      ...(response?.status ? { status: response.status } : {}),
    };
  } catch (error) {
    if (error instanceof EmailAPIError) {
      if (error.code === "recipient_suppressed") {
        return { sent: false, reason: "recipient_suppressed" };
      }
      return {
        sent: false,
        reason: "error",
        ...(error.code ? { code: error.code } : {}),
        ...(error.status ? { status: error.status } : {}),
        message: error.message,
      };
    }
    throw error;
  }
}
