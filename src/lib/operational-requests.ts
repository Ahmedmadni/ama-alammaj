export const REVIEW_STATUSES = ["incomplete", "new", "qualified"] as const;

export const OPERATIONAL_STATUSES = [
  "assigned",
  "contacted",
  "following_up",
  "customer",
  "completed",
] as const;

export const ARCHIVE_STATUSES = ["rejected", "closed", "cancelled", "not_interested"] as const;

export const EDITABLE_OPERATIONAL_STATUSES = [
  "contacted",
  "following_up",
  "customer",
  "completed",
  "closed",
  "cancelled",
  "not_interested",
] as const;

type RequestLifecycle = {
  status: string;
  assigned_to: string | null;
};

export function isActiveReviewRequest(request: RequestLifecycle): boolean {
  if (request.status === "incomplete" || request.status === "new") return true;
  return request.status === "qualified" && request.assigned_to === null;
}

export function isOperationalRequest(request: RequestLifecycle): boolean {
  return (
    request.assigned_to !== null &&
    (OPERATIONAL_STATUSES as readonly string[]).includes(request.status)
  );
}

export function isArchivedRequest(request: Pick<RequestLifecycle, "status">): boolean {
  return (ARCHIVE_STATUSES as readonly string[]).includes(request.status);
}
