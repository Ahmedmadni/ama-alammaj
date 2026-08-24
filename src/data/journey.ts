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
    serviceSlug: "admin-operations-support",
    serviceLabel: "الدعم الإداري والتشغيلي",
  },
  {
    id: "website",
    label: "أحتاج إلى تطوير أو تحسين موقعي الإلكتروني",
    serviceSlug: "ai-digital-solutions",
    serviceLabel: "الذكاء الاصطناعي والحلول الرقمية",
  },
  {
    id: "growth",
    label: "أحتاج إلى زيادة وصولي وجذب عملاء جدد",
    serviceSlug: "marketing-market-research",
    serviceLabel: "التسويق وأبحاث السوق",
  },
  {
    id: "starting",
    label: "أبدأ مشروعًا جديدًا وأحتاج إلى أساس منظم",
    serviceSlug: "admin-operations-support",
    serviceLabel: "الدعم الإداري والتشغيلي",
  },
  {
    id: "systems",
    label: "أحتاج إلى اختيار الأنظمة والبرامج المناسبة",
    serviceSlug: "ai-digital-solutions",
    serviceLabel: "الذكاء الاصطناعي والحلول الرقمية",
  },
  {
    id: "unsure",
    label: "لدي احتياج محدد ولا أعرف الخدمة المناسبة",
    serviceSlug: "admin-operations-support",
    serviceLabel: "الدعم الإداري والتشغيلي",
  },
];

export const situationById = (id: string) => situations.find((s) => s.id === id);

/** مصادر العملاء المحتملين — تُحفظ كما هي ولا تُستبدل لاحقًا. */
export const LEAD_SOURCES = {
  smartJourney: "homepage-smart-journey",
  servicePage: "service-page",
  directRequest: "direct-request",
} as const;
