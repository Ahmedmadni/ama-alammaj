/**
 * دورة حياة العميل المحتمل — مصدر واحد للحالات يستخدمه:
 * - لوحة طلبات الخدمة (/admin/requests)
 * - لوحة العملاء (/admin/customers)
 * - قائمة مراجعة الطلبات (/admin/review)
 * القيمة (value) تُحفظ في عمود service_requests.status، والتسمية (label) للعرض.
 */
export const leadStatuses = [
  { value: "incomplete", label: "غير مكتمل" },
  { value: "new", label: "جديد" },
  { value: "rejected", label: "مرفوض" },
  { value: "qualified", label: "معتمد" },
  { value: "assigned", label: "مُسند لموظف" },
  { value: "contacted", label: "تم التواصل" },
  { value: "following_up", label: "قيد المتابعة" },
  { value: "customer", label: "عميل" },
  { value: "completed", label: "مكتمل" },
  { value: "closed", label: "مغلق" },
  { value: "cancelled", label: "ملغي" },
  { value: "not_interested", label: "غير مهتم" },
] as const;

export type LeadStatus = (typeof leadStatuses)[number]["value"];

export const leadStatusLabel = (value: string): string =>
  leadStatuses.find((s) => s.value === value)?.label ?? value;

/** الطلبات غير المكتملة تُعرض بشكل مميّز في اللوحة (لم يُرسلها العميل بعد). */
export const isIncomplete = (status: string) => status === "incomplete";
