/* eslint-disable prettier/prettier */
import { sendAppEmail } from "@/lib/email/send-app-email.server";
import type { CommunicationChannelAdapter, CommunicationSendResult } from "./adapters";
import { businessTemplateByKey } from "./templates";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const renderTemplate = (source: string, variables: Record<string, string>) =>
  source.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_, key: string) => variables[key] ?? "");

function mapEmailResult(
  result: Awaited<ReturnType<typeof sendAppEmail>>,
): CommunicationSendResult {
  if (result.sent) {
    return {
      status: "sent",
      provider: "lovable-email",
      ...(result.messageId ? { providerMessageId: result.messageId } : {}),
    };
  }
  if (result.reason === "recipient_suppressed") {
    return { status: "suppressed", provider: "lovable-email" };
  }
  return {
    status: "failed",
    provider: "lovable-email",
    ...(result.code ? { errorCode: result.code } : {}),
    errorMessage: result.message,
  };
}

export async function sendManualCommunicationEmail(input: {
  recipient: string;
  subject: string;
  body: string;
  idempotencyKey: string;
  templateKey?: string;
}): Promise<CommunicationSendResult> {
  const text = input.body.trim();
  const htmlBody = escapeHtml(text).replaceAll("\n", "<br />");
  const result = await sendAppEmail({
    to: input.recipient,
    subject: input.subject.trim(),
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8;color:#0A104C"><p>${htmlBody}</p></div>`,
    text,
    label: input.templateKey ?? "communication-manual-email",
    idempotencyKey: input.idempotencyKey,
  });
  return mapEmailResult(result);
}

export const emailCommunicationAdapter: CommunicationChannelAdapter = {
  channel: "email",
  async send(input) {
    const template = businessTemplateByKey(input.templateKey);
    if (!template || template.channel !== "email" || !template.enabled) {
      return {
        status: "failed",
        provider: "lovable-email",
        errorCode: "template_unavailable",
        errorMessage: `Email template '${input.templateKey}' is unavailable.`,
      };
    }

    const missing = template.requiredVariables.filter((key) => !input.variables[key]);
    if (missing.length > 0) {
      return {
        status: "failed",
        provider: "lovable-email",
        errorCode: "missing_template_variables",
        errorMessage: `Missing variables: ${missing.join(", ")}`,
      };
    }

    const subject = renderTemplate(template.subject ?? "AMA", input.variables);
    const text = renderTemplate(template.body, input.variables);
    const html = `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8;color:#0A104C"><p>${escapeHtml(text)}</p></div>`;
    const result = await sendAppEmail({
      to: input.recipient,
      subject,
      html,
      text,
      label: input.templateKey,
      idempotencyKey: input.idempotencyKey,
    });
    return mapEmailResult(result);
  },
};
