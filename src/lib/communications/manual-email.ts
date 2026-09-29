/* eslint-disable prettier/prettier */
import { isOperationalRequest } from "@/lib/operational-requests";
import { businessTemplateByKey } from "./templates";

export type CommunicationRequestTarget = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  service: string;
  status: string;
  assigned_to: string | null;
};

export type ManualEmailDraft = {
  subject: string;
  body: string;
  templateKey?: string;
};

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function canSendToRequest(
  target: CommunicationRequestTarget,
  userId: string,
  elevated: boolean,
): boolean {
  if (!isOperationalRequest(target)) return false;
  return elevated || target.assigned_to === userId;
}

export function trustedTemplateVariables(target: CommunicationRequestTarget): Record<string, string> {
  return {
    customer_name: target.name.trim() || "عميل AMA",
    request_id: target.id,
    service_name: target.service.trim() || "خدمات AMA",
    assignee_name: "فريق AMA",
    status_label: target.status,
  };
}

export function interpolateTemplate(source: string, variables: Record<string, string>): string {
  return source.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_, key: string) => variables[key] ?? "");
}

export function resolveManualEmailDraft(
  target: CommunicationRequestTarget,
  templateKey?: string,
): ManualEmailDraft {
  if (!templateKey) return { subject: "", body: "" };
  const template = businessTemplateByKey(templateKey);
  if (!template || !template.enabled || template.channel !== "email") {
    throw new Error("template_unavailable");
  }
  const variables = trustedTemplateVariables(target);
  const missing = template.requiredVariables.filter((key) => !variables[key]);
  if (missing.length > 0) throw new Error("missing_template_variables");
  return {
    templateKey,
    subject: interpolateTemplate(template.subject ?? "AMA", variables),
    body: interpolateTemplate(template.body, variables),
  };
}

export function buildManualEmailIdempotencyKey(userId: string, requestId: string, attemptId: string) {
  return `manual-email:${userId}:${requestId}:${attemptId}`;
}

export function isCommunicationTableMissing(error: unknown): boolean {
  const candidate = error as { code?: string; message?: string } | null;
  const code = candidate?.code ?? "";
  const message = candidate?.message?.toLowerCase() ?? "";
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    message.includes("communication_messages") &&
      (message.includes("does not exist") || message.includes("schema cache"))
  );
}
