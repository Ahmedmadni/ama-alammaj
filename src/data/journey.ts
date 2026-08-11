/**
 * رحلة الخدمة الذكية — حالات العميل مرتبطة بخدمات موجودة فعلًا في الكتالوج
 * (slug من جدول services / المحتوى الثابت المقابل له). لا تُضاف هنا أي خدمة
 * غير موجودة، والوصف يأتي من بيانات الخدمة نفسها لا من نص مُختلق.
 *
 * serviceLabel يطابق قيمة من serviceOptions في src/data/site.ts ليصل النموذج
 * إلى الخدمة الصحيحة دون أن يعيد العميل اختيارها.
 */
export type Situation = {
  id: string;
  label: string;
  /** slug خدمة موجودة في /solutions/$slug */
  serviceSlug: string;
  /** التسمية المستخدمة في قائمة الخدمات داخل نموذج الطلب */
  serviceLabel: string;
};

export const situations: Situation[] = [
  {
    id: "project-support",
    label: "لدي مشروع قائم وأحتاج إلى ترتيب الإجراءات والدعم الداخلي",
    serviceSlug: "ops",
    serviceLabel: "دعم التنظيم والتشغيل",
  },
  {
    id: "website",
    label: "أحتاج إلى تطوير أو تحسين موقعي الإلكتروني",
    serviceSlug: "digital",
    serviceLabel: "الحلول الرقمية (موقع/متجر)",
  },
  {
    id: "growth",
    label: "أحتاج إلى زيادة وصولي وجذب عملاء جدد",
    serviceSlug: "marketing",
    serviceLabel: "حلول التسويق والنمو",
  },
  {
    id: "starting",
    label: "أبدأ مشروعًا جديدًا وأحتاج إلى أساس منظم",
    serviceSlug: "startups",
    serviceLabel: "حلول الشركات الناشئة",
  },
  {
    id: "systems",
    label: "أحتاج إلى اختيار الأنظمة والبرامج المناسبة",
    serviceSlug: "systems",
    serviceLabel: "البرامج والأنظمة",
  },
  {
    id: "unsure",
    label: "لدي احتياج محدد ولا أعرف الخدمة المناسبة",
    serviceSlug: "startups",
    serviceLabel: "حلول الشركات الناشئة",
  },
];

export const situationById = (id: string) => situations.find((s) => s.id === id);

/** مصادر العملاء المحتملين — تُحفظ كما هي ولا تُستبدل لاحقًا. */
export const LEAD_SOURCES = {
  smartJourney: "homepage-smart-journey",
  servicePage: "service-page",
  directRequest: "direct-request",
} as const;
