/**
 * رحلة الخدمة الذكية — حالات العميل مرتبطة بأدق مستوى حقيقي في التصنيف
 * المعتمد (Pillar → Group → Sub-service) يدعمه فعلًا وصف الحالة، لا بقطاع
 * كامل كأنه الخدمة النهائية. subServiceSlug يُترك فارغًا حين لا توجد خدمة
 * فرعية واحدة تُمثّل الحالة بصدق (عندها تُفضَّل المجموعة)، ولا يُختلَق ربط.
 */
export type Situation = {
  id: string;
  label: string;
  labelEn: string;
  /** slug قطاع من SERVICE_TAXONOMY */
  pillarSlug: string;
  /** slug مجموعة ضمن ذلك القطاع — اختياري */
  groupSlug?: string;
  /** slug خدمة فرعية ضمن تلك المجموعة — اختياري، أدق مستوى ممكن */
  subServiceSlug?: string;
};

export const situations: Situation[] = [
  {
    id: "project-support",
    label: "لدي مشروع قائم وأحتاج إلى ترتيب الإجراءات والدعم الداخلي",
    labelEn: "I have an existing project and need to organize its processes and internal support",
    pillarSlug: "admin-operations-support",
    groupSlug: "institutional-structuring",
    subServiceSlug: "workflow-development",
  },
  {
    id: "website",
    label: "أحتاج إلى تطوير أو تحسين موقعي الإلكتروني",
    labelEn: "I need to build or improve my website",
    pillarSlug: "ai-digital-solutions",
    groupSlug: "software-digital-experiences",
    subServiceSlug: "app-development",
  },
  {
    id: "growth",
    label: "أحتاج إلى زيادة وصولي وجذب عملاء جدد",
    labelEn: "I need to reach more people and attract new customers",
    pillarSlug: "marketing-market-research",
    groupSlug: "marketing-execution",
    subServiceSlug: "campaign-management",
  },
  {
    id: "starting",
    label: "أبدأ مشروعًا جديدًا وأحتاج إلى أساس منظم",
    labelEn: "I'm starting a new project and need an organized foundation",
    pillarSlug: "admin-operations-support",
    groupSlug: "institutional-structuring",
    subServiceSlug: "process-restructuring",
  },
  {
    id: "systems",
    label: "أحتاج إلى اختيار الأنظمة والبرامج المناسبة",
    labelEn: "I need help choosing the right systems and software",
    // لا خدمة فرعية واحدة تمثّل "اختيار الأنظمة" بصدق ضمن المجموعة الحالية
    // (تكامل الأنظمة والاستضافة تحديدًا لا تعني الاختيار)، فتُفضَّل المجموعة.
    pillarSlug: "ai-digital-solutions",
    groupSlug: "systems-digital-infrastructure",
  },
  {
    id: "unsure",
    label: "لدي احتياج محدد ولا أعرف الخدمة المناسبة",
    labelEn: "I have a specific need but I'm not sure which service fits",
    pillarSlug: "admin-operations-support",
  },
];

export const situationById = (id: string) => situations.find((s) => s.id === id);

/** مصادر العملاء المحتملين — تُحفظ كما هي ولا تُستبدل لاحقًا. */
export const LEAD_SOURCES = {
  smartJourney: "homepage-smart-journey",
  servicePage: "service-page",
  directRequest: "direct-request",
} as const;
