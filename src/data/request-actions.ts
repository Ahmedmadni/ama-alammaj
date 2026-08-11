/**
 * أنواع الإجراءات المتاحة على طلب الخدمة — قائمة محكومة يشترك فيها
 * نموذج "اتخاذ إجراء" وسجل الإجراءات.
 */
export const actionTypes = [
  { value: "call", label: "اتصال هاتفي" },
  { value: "whatsapp", label: "واتساب" },
  { value: "email", label: "بريد إلكتروني" },
  { value: "meeting", label: "اجتماع" },
  { value: "quote_sent", label: "إرسال عرض سعر" },
  { value: "follow_up", label: "متابعة" },
  { value: "data_update", label: "تحديث بيانات" },
  { value: "reassigned", label: "تحويل لمستخدم آخر" },
  { value: "other", label: "إجراء آخر" },
] as const;

export type ActionType = (typeof actionTypes)[number]["value"];

export const actionTypeLabel = (value: string): string =>
  actionTypes.find((a) => a.value === value)?.label ?? value;

export type RequestAction = {
  id: string;
  request_id: string;
  action_type: string;
  description: string | null;
  performed_by: string;
  performed_by_name: string | null;
  created_at: string;
};
