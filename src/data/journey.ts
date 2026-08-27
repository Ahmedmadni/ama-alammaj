/**
 * رحلة الخدمة الذكية — حالات العميل مرتبطة بخدمات فرعية فعلية موجودة في
 * الكتالوج (نفس الـ id/slug المستخدم في /solutions/$slug وفي جدول services)،
 * لا بالفئات التنظيمية الثلاث. لا تُضاف هنا أي خدمة غير موجودة.
 *
 * serviceLabel يطابق عنوان الخدمة الفرعية نفسه (Solution.title) — لا أحد
 * خيارات serviceOptions الثلاثة — ليصل النموذج إلى الخدمة الفرعية الصحيحة
 * فعليًا دون أن يعيد العميل اختيارها (راجع service-request.tsx: presetService).
 */
export type Situation = {
  id: string;
  label: string;
  labelEn: string;
  /** id خدمة فرعية فعلية موجودة في /solutions/$slug (Solution.id) */
  serviceSlug: string;
  /** عنوان الخدمة الفرعية نفسه (Solution.title) — يُستخدم لتعبئة نموذج الطلب مسبقًا */
  serviceLabel: string;
};

export const situations: Situation[] = [
  {
    id: "project-support",
    label: "لدي مشروع قائم وأحتاج إلى ترتيب الإجراءات والدعم الداخلي",
    labelEn: "I have an existing project and need to organize its processes and internal support",
    serviceSlug: "ops",
    serviceLabel: "دعم التنظيم والتشغيل",
  },
  {
    id: "website",
    label: "أحتاج إلى تطوير أو تحسين موقعي الإلكتروني",
    labelEn: "I need to build or improve my website",
    serviceSlug: "digital",
    serviceLabel: "الحلول الرقمية",
  },
  {
    id: "growth",
    label: "أحتاج إلى زيادة وصولي وجذب عملاء جدد",
    labelEn: "I need to reach more people and attract new customers",
    serviceSlug: "marketing",
    serviceLabel: "حلول التسويق والنمو",
  },
  {
    id: "starting",
    label: "أبدأ مشروعًا جديدًا وأحتاج إلى أساس منظم",
    labelEn: "I'm starting a new project and need an organized foundation",
    serviceSlug: "startups",
    serviceLabel: "حلول الشركات الناشئة",
  },
  {
    id: "systems",
    label: "أحتاج إلى اختيار الأنظمة والبرامج المناسبة",
    labelEn: "I need help choosing the right systems and software",
    serviceSlug: "systems",
    serviceLabel: "البرامج والأنظمة",
  },
  {
    id: "unsure",
    label: "لدي احتياج محدد ولا أعرف الخدمة المناسبة",
    labelEn: "I have a specific need but I'm not sure which service fits",
    serviceSlug: "ops",
    serviceLabel: "دعم التنظيم والتشغيل",
  },
];

export const situationById = (id: string) => situations.find((s) => s.id === id);

/** مصادر العملاء المحتملين — تُحفظ كما هي ولا تُستبدل لاحقًا. */
export const LEAD_SOURCES = {
  smartJourney: "homepage-smart-journey",
  servicePage: "service-page",
  directRequest: "direct-request",
} as const;
