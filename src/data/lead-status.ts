/**
 * دورة حياة العميل المحتمل — مصدر واحد للحالات يستخدمه:
 * - لوحة طلبات الخدمة (/admin/requests)
 * - لوحة العملاء (/admin/customers)
 * القيمة (value) تُحفظ في عمود service_requests.status، والتسمية (label) للعرض.
 */
export const leadStatuses = [
  { value: "new", label: "جديد" },
  { value: "contacted", label: "تم التواصل" },
  { value: "following_up", label: "قيد المتابعة" },
  { value: "qualified", label: "مؤهل" },
  { value: "customer", label: "عميل" },
  { value: "closed", label: "مغلق" },
  { value: "not_interested", label: "غير مهتم" },
] as const;

export type LeadStatus = (typeof leadStatuses)[number]["value"];

export const leadStatusLabel = (value: string): string =>
  leadStatuses.find((s) => s.value === value)?.label ?? value;
