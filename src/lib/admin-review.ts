import { supabase } from "@/integrations/supabase/client";

/**
 * أدوات مشتركة لقائمة "مراجعة الطلبات":
 * - التحقق من صلاحية admin (تحقق فعلي من جدول user_roles، والـ RPCs نفسها تفرض الصلاحية في القاعدة).
 * - عدّاد الطلبات بانتظار المراجعة + حدث بسيط لتحديثه في الشريط الجانبي بعد أي عملية.
 */

export const PENDING_STATUS = "new";
export const REVIEW_STATUSES = ["incomplete", PENDING_STATUS] as const;
const REFRESH_EVENT = "ama:pending-requests-changed";

export async function isCurrentUserAdmin(): Promise<boolean> {
  const { data: userData } = await supabase.auth.getUser();
  const uid = userData.user?.id;
  if (!uid) return false;
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", uid)
    .eq("role", "admin")
    .maybeSingle();
  if (error) return false;
  return Boolean(data);
}

export async function fetchPendingReviewCount(): Promise<number> {
  const { count, error } = await supabase
    .from("service_requests")
    .select("id", { count: "exact", head: true })
    .in("status", [...REVIEW_STATUSES]);
  if (error) return 0;
  return count ?? 0;
}

/** يُستدعى بعد اعتماد/رفض/حذف طلب حتى يُحدَّث الـ badge فورًا. */
export function notifyPendingChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(REFRESH_EVENT));
}

export function onPendingChanged(handler: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(REFRESH_EVENT, handler);
  return () => window.removeEventListener(REFRESH_EVENT, handler);
}
