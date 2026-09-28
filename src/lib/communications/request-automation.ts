import type { CommunicationEventKey } from "./events";

export type AutomatedRequestEventKey = Exclude<CommunicationEventKey, "account_created">;

export const AUTOMATED_REQUEST_EVENTS: readonly AutomatedRequestEventKey[] = [
  "request_received",
  "request_approved",
  "request_assigned",
  "request_status_changed",
  "request_completed",
] as const;

export function templateKeyForRequestEvent(eventKey: AutomatedRequestEventKey): string {
  switch (eventKey) {
    case "request_received":
      return "request-received-email-ar";
    case "request_approved":
      return "request-approved-email-ar";
    case "request_assigned":
      return "request-assigned-email-ar";
    case "request_status_changed":
      return "request-status-changed-email-ar";
    case "request_completed":
      return "request-completed-email-ar";
  }
}

export function automaticRequestIdempotencyKey(
  eventKey: AutomatedRequestEventKey,
  requestId: string,
  qualifier?: string | null,
): string {
  const suffix = qualifier?.trim();
  return suffix
    ? `request:${requestId}:${eventKey}:${suffix}`
    : `request:${requestId}:${eventKey}`;
}

export function lifecycleEventForStatus(status: string): AutomatedRequestEventKey | null {
  if (status === "completed") return "request_completed";
  if (["contacted", "following_up", "customer"].includes(status)) {
    return "request_status_changed";
  }
  return null;
}

export function statusLabelAr(status: string): string {
  const labels: Record<string, string> = {
    assigned: "تم الإسناد",
    contacted: "تم التواصل",
    following_up: "قيد المتابعة",
    customer: "عميل",
    completed: "مكتمل",
  };
  return labels[status] ?? status;
}

export function qualifierForRequestEvent(
  eventKey: AutomatedRequestEventKey,
  request: { status: string; assigned_to: string | null },
): string | null {
  if (eventKey === "request_assigned") return request.assigned_to;
  if (eventKey === "request_status_changed") return request.status;
  return null;
}
