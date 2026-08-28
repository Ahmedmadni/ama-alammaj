import solutionOps from "@/assets/solution-ops.jpg";
import solutionMarketing from "@/assets/solution-marketing.jpg";
import solutionDigital from "@/assets/solution-digital.jpg";

/**
 * تصنيف الخدمات المعتمد (Pillar ← Group ← Sub-service) — النسخة الثابتة،
 * وهي أيضًا مصدر بذر جدول القاعدة ومصدر الاحتياط عند تعذّر الوصول إليها.
 * 3 قطاعات رئيسية × 7 مجموعات خدمة × 20 خدمة فرعية بالضبط. لا تُضاف أو
 * تُحذف أي خدمة، ولا يُعاد تسمية أي قطاع/مجموعة معتمدة، دون تحديث معتمد جديد
 * من التدقيق المستقل (Codex).
 */

export type SubServiceTaxonomy = {
  slug: string;
  titleAr: string;
  titleEn: string;
  shortDescAr: string;
  shortDescEn: string;
  isSelectable: boolean;
  sortOrder: number;
};

export type ServiceGroupTaxonomy = {
  slug: string;
  titleAr: string;
  titleEn: string;
  sortOrder: number;
  subServices: readonly SubServiceTaxonomy[];
};

export type ServicePillarTaxonomy = {
  /** slug المسار العام /solutions/$slug — لا يتغيّر دون قرار SEO صريح. */
  slug: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  /** صورة صريحة خاصة بهذا القطاع فقط — لا احتياط مشترك بين القطاعات الثلاثة. */
  image: string;
  sortOrder: number;
  groups: readonly ServiceGroupTaxonomy[];
};

export const SERVICE_TAXONOMY: readonly ServicePillarTaxonomy[] = [
  {
    slug: "admin-operations-support",
    titleAr: "الدعم الإداري والتشغيلي",
    titleEn: "Administrative & Operational Support",
    descriptionAr:
      "هيكلة العمليات الإدارية والمالية والتشغيلية، وإدارة الأعمال المكتبية اليومية — لمنشآت تحتاج أساسًا تنظيميًا واضحًا يقل معه الاعتماد على الأشخاص.",
    descriptionEn:
      "Structuring administrative, financial, and operational processes, plus day-to-day office management — for businesses that need a clear organizational foundation that reduces dependency on specific people.",
    image: solutionOps,
    sortOrder: 1,
    groups: [
      {
        slug: "institutional-structuring",
        titleAr: "الهيكلة والتطوير المؤسسي",
        titleEn: "Institutional Structuring & Development",
        sortOrder: 1,
        subServices: [
          {
            slug: "process-restructuring",
            titleAr: "إعادة تأهيل وهيكلة العمليات الإدارية والمالية والتشغيلية",
            titleEn: "Administrative, Financial & Operational Process Restructuring",
            shortDescAr: "إعادة بناء العمليات الأساسية لتعمل بكفاءة مع نمو المنشأة.",
            shortDescEn: "Rebuilding core processes to work efficiently as the business grows.",
            isSelectable: true,
            sortOrder: 1,
          },
          {
            slug: "workflow-development",
            titleAr: "تطوير وتنظيم الإجراءات وسير العمل",
            titleEn: "Workflow & Procedure Development",
            shortDescAr: "توثيق وتنظيم مسارات العمل والمسؤوليات بوضوح.",
            shortDescEn: "Documenting and organizing workflows and responsibilities clearly.",
            isSelectable: true,
            sortOrder: 2,
          },
          {
            slug: "executive-consulting",
            titleAr: "الاستشارات الإدارية العليا",
            titleEn: "Executive Management Consulting",
            shortDescAr: "استشارات إدارية على مستوى القرار الاستراتيجي.",
            shortDescEn: "Management consulting at the strategic decision-making level.",
            isSelectable: true,
            sortOrder: 3,
          },
        ],
      },
      {
        slug: "office-admin-support",
        titleAr: "الدعم الإداري والتشغيلي",
        titleEn: "Integrated Office & Administrative Support",
        sortOrder: 2,
        subServices: [
          {
            slug: "office-integrated-services",
            titleAr: "الخدمات الإدارية المتكاملة للمكاتب",
            titleEn: "Integrated Administrative Services for Offices",
            shortDescAr: "إدارة الأعمال المكتبية اليومية بشكل متكامل.",
            shortDescEn: "Comprehensive management of day-to-day office operations.",
            isSelectable: true,
            sortOrder: 1,
          },
          {
            slug: "data-documents-invoices",
            titleAr: "تنظيم وإدخال البيانات والمستندات والفواتير",
            titleEn: "Data, Document & Invoice Organization and Entry",
            shortDescAr: "تنظيم وإدخال البيانات والمستندات والفواتير بدقة.",
            shortDescEn: "Accurate organization and entry of data, documents, and invoices.",
            isSelectable: true,
            sortOrder: 2,
          },
          {
            slug: "business-follow-up",
            titleAr: "متابعة الأعمال والإجراءات الإدارية",
            titleEn: "Business & Administrative Procedure Follow-up",
            shortDescAr: "متابعة دورية لإنجاز الإجراءات الإدارية دون تعطيل.",
            shortDescEn: "Regular follow-up so administrative procedures never stall.",
            isSelectable: true,
            sortOrder: 3,
          },
        ],
      },
    ],
  },
  {
    slug: "marketing-market-research",
    titleAr: "التسويق وأبحاث السوق",
    titleEn: "Marketing & Market Research",
    descriptionAr:
      "من تنفيذ الحملات والمحتوى إلى دراسة السوق والمنافسين — لأصحاب الأعمال الذين يريدون قرارات تسويقية مبنية على بيانات حقيقية بدل التخمين.",
    descriptionEn:
      "From campaign and content execution to market and competitor research — for businesses that want marketing decisions built on real data instead of guesswork.",
    image: solutionMarketing,
    sortOrder: 2,
    groups: [
      {
        slug: "marketing-execution",
        titleAr: "التسويق والتنفيذ",
        titleEn: "Marketing & Execution",
        sortOrder: 1,
        subServices: [
          {
            slug: "marketing-services",
            titleAr: "تقديم الخدمات التسويقية",
            titleEn: "Marketing Services Delivery",
            shortDescAr: "تنفيذ الخدمات التسويقية الأساسية لمشروعك.",
            shortDescEn: "Delivering the core marketing services your project needs.",
            isSelectable: true,
            sortOrder: 1,
          },
          {
            slug: "campaign-management",
            titleAr: "إدارة وتنفيذ الحملات التسويقية",
            titleEn: "Marketing Campaign Management & Execution",
            shortDescAr: "إدارة الحملات المدفوعة من التخطيط إلى القياس.",
            shortDescEn: "Managing paid campaigns from planning through measurement.",
            isSelectable: true,
            sortOrder: 2,
          },
          {
            slug: "digital-content-marketing",
            titleAr: "التسويق الرقمي والمحتوى",
            titleEn: "Digital & Content Marketing",
            shortDescAr: "محتوى وتسويق رقمي يبني حضورًا مستمرًا للعلامة.",
            shortDescEn: "Digital and content marketing that builds a consistent brand presence.",
            isSelectable: true,
            sortOrder: 3,
          },
        ],
      },
      {
        slug: "market-research-analysis",
        titleAr: "أبحاث السوق والتحليل",
        titleEn: "Market Research & Analysis",
        sortOrder: 2,
        subServices: [
          {
            slug: "market-competitor-study",
            titleAr: "دراسة الأسواق والمنافسين",
            titleEn: "Market & Competitor Studies",
            shortDescAr: "فهم موقع مشروعك مقارنة بالسوق والمنافسين.",
            shortDescEn:
              "Understanding your project's position against the market and competitors.",
            isSelectable: true,
            sortOrder: 1,
          },
          {
            slug: "market-research-surveys",
            titleAr: "أبحاث السوق واستطلاعات الرأي",
            titleEn: "Market Research & Opinion Surveys",
            shortDescAr: "جمع بيانات ميدانية موثوقة تدعم قراراتك.",
            shortDescEn: "Collecting reliable field data to support your decisions.",
            isSelectable: true,
            sortOrder: 2,
          },
          {
            slug: "customer-opportunity-analysis",
            titleAr: "تحليل العملاء والفرص السوقية",
            titleEn: "Customer & Market Opportunity Analysis",
            shortDescAr: "تحليل سلوك العملاء لاكتشاف فرص نمو حقيقية.",
            shortDescEn: "Analyzing customer behavior to uncover real growth opportunities.",
            isSelectable: true,
            sortOrder: 3,
          },
        ],
      },
    ],
  },
  {
    slug: "ai-digital-solutions",
    titleAr: "الذكاء الاصطناعي والحلول الرقمية",
    titleEn: "AI & Digital Solutions",
    descriptionAr:
      "من الذكاء الاصطناعي والأتمتة إلى تطوير البرمجيات والبنية الرقمية — لمشاريع تحتاج حضورًا وأنظمة رقمية تعمل فعليًا لا مجرد واجهة.",
    descriptionEn:
      "From AI and automation to software development and digital infrastructure — for projects that need digital systems that actually work, not just a front-end.",
    image: solutionDigital,
    sortOrder: 3,
    groups: [
      {
        slug: "ai-automation",
        titleAr: "الذكاء الاصطناعي والأتمتة",
        titleEn: "AI & Automation",
        sortOrder: 1,
        subServices: [
          {
            slug: "ai-solutions-technologies",
            titleAr: "حلول وتقنيات الذكاء الاصطناعي",
            titleEn: "AI Solutions & Technologies",
            shortDescAr: "توظيف تقنيات الذكاء الاصطناعي في مشروعك عمليًا.",
            shortDescEn: "Applying AI technologies to your project in practical ways.",
            isSelectable: true,
            sortOrder: 1,
          },
          {
            slug: "business-process-automation",
            titleAr: "أتمتة الأعمال والإجراءات",
            titleEn: "Business Process Automation",
            shortDescAr: "أتمتة المهام المتكررة لتوفير وقت الفريق.",
            shortDescEn: "Automating repetitive tasks to free up your team's time.",
            isSelectable: true,
            sortOrder: 2,
          },
          {
            slug: "big-data-analytics",
            titleAr: "البيانات الضخمة وعلم وتحليل البيانات",
            titleEn: "Big Data, Data Science & Analytics",
            shortDescAr: "تحويل البيانات المتراكمة إلى قرارات واضحة.",
            shortDescEn: "Turning accumulated data into clear decisions.",
            isSelectable: true,
            sortOrder: 3,
          },
        ],
      },
      {
        slug: "software-digital-experiences",
        titleAr: "تطوير البرمجيات والتجارب الرقمية",
        titleEn: "Software Development & Digital Experiences",
        sortOrder: 2,
        subServices: [
          {
            slug: "app-development",
            titleAr: "تطوير التطبيقات",
            titleEn: "Application Development",
            shortDescAr: "بناء تطبيقات ويب وجوال تخدم أهداف عملك.",
            shortDescEn: "Building web and mobile applications that serve your business goals.",
            isSelectable: true,
            sortOrder: 1,
          },
          {
            slug: "ui-ux-design",
            titleAr: "تصميم واجهة وتجربة المستخدم",
            titleEn: "UI/UX Design",
            shortDescAr: "تصميم واجهات واضحة تسهّل رحلة المستخدم.",
            shortDescEn: "Designing clear interfaces that ease the user's journey.",
            isSelectable: true,
            sortOrder: 2,
          },
          {
            slug: "software-tech-solutions",
            titleAr: "تطوير البرمجيات والحلول التقنية",
            titleEn: "Software Development & Technical Solutions",
            shortDescAr: "حلول برمجية مخصصة لاحتياج تقني محدد.",
            shortDescEn: "Custom software solutions built for a specific technical need.",
            isSelectable: true,
            sortOrder: 3,
          },
        ],
      },
      {
        slug: "systems-digital-infrastructure",
        titleAr: "الأنظمة والبنية الرقمية",
        titleEn: "Systems & Digital Infrastructure",
        sortOrder: 3,
        subServices: [
          {
            slug: "systems-integration",
            titleAr: "تكامل وربط الأنظمة",
            titleEn: "Systems Integration",
            shortDescAr: "ربط الأنظمة المختلفة لتعمل كمنظومة واحدة.",
            shortDescEn: "Connecting different systems to work as one integrated whole.",
            isSelectable: true,
            sortOrder: 1,
          },
          {
            slug: "web-app-hosting",
            titleAr: "استضافة المواقع والتطبيقات",
            titleEn: "Website & Application Hosting",
            shortDescAr: "استضافة موثوقة تُبقي موقعك وتطبيقك متاحين دومًا.",
            shortDescEn: "Reliable hosting that keeps your site and app always available.",
            isSelectable: true,
            sortOrder: 2,
          },
        ],
      },
    ],
  },
] as const;

export function pillarBySlug(slug: string): ServicePillarTaxonomy | undefined {
  return SERVICE_TAXONOMY.find((p) => p.slug === slug);
}

export function groupBySlug(
  pillarSlug: string,
  groupSlug: string,
): ServiceGroupTaxonomy | undefined {
  return pillarBySlug(pillarSlug)?.groups.find((g) => g.slug === groupSlug);
}

export function subServiceBySlug(
  pillarSlug: string,
  groupSlug: string,
  subServiceSlug: string,
): SubServiceTaxonomy | undefined {
  return groupBySlug(pillarSlug, groupSlug)?.subServices.find((s) => s.slug === subServiceSlug);
}

/** يبحث عن خدمة فرعية بصرف النظر عن القطاع/المجموعة — لتفضيل الخدمات (الروابط القديمة، الطلب المسبق). */
export function findSubServiceAnywhere(
  subServiceSlug: string,
):
  | { pillar: ServicePillarTaxonomy; group: ServiceGroupTaxonomy; sub: SubServiceTaxonomy }
  | undefined {
  for (const pillar of SERVICE_TAXONOMY) {
    for (const group of pillar.groups) {
      const sub = group.subServices.find((s) => s.slug === subServiceSlug);
      if (sub) return { pillar, group, sub };
    }
  }
  return undefined;
}

export type ResolvedSelection = {
  pillar: ServicePillarTaxonomy;
  group?: ServiceGroupTaxonomy | undefined;
  subService?: SubServiceTaxonomy | undefined;
};

/**
 * يحلّ اختيارًا (pillarSlug + group/sub-service اختياريَّين) إلى أدق عقدة
 * حقيقية موجودة فعلًا في التصنيف المعطى — يُستخدم من رحلة الخدمة الذكية
 * ومعاينة الطلب المسبق. يعمل على تصنيف مُمرَّر (ثابت أو من القاعدة)، لا
 * يفترض SERVICE_TAXONOMY دومًا.
 */
export function resolveSelection(
  taxonomy: readonly ServicePillarTaxonomy[],
  pillarSlug: string,
  groupSlug?: string,
  subServiceSlug?: string,
): ResolvedSelection | undefined {
  const pillar = taxonomy.find((p) => p.slug === pillarSlug);
  if (!pillar) return undefined;
  const group = groupSlug ? pillar.groups.find((g) => g.slug === groupSlug) : undefined;
  const subService =
    group && subServiceSlug ? group.subServices.find((s) => s.slug === subServiceSlug) : undefined;
  return { pillar, group, subService };
}

export type TaxonomySelectionSlugs = {
  pillarSlug: string | null;
  groupSlug: string | null;
  subServiceSlug: string | null;
};

/**
 * يُطابق (ويُختبَر بما يُطابق) حرفيًا معنى الدمج داخل resolve_taxonomy_selection
 * ومُستدعيَيه save_lead_draft/submit_lead_draft
 * (supabase/migrations/20260827235009_service_taxonomy.sql): قيمة `undefined`
 * تعني "لم يُرسل هذا المستوى" فتبقى القيمة الحالية كما هي، أما `null`/"" فتعني
 * "أُرسل عمدًا لمسح هذا المستوى" — ومسح أي قطاع/مجموعة يمسح أيضًا كل ما تحته لم
 * يُرسَل صريحًا مع الطلب نفسه، حتى لا تبقى علاقة قديمة غير متوافقة مع الأصل
 * الجديد. لا تتحقق هذه الدالة وحدها من الانتماء الفعلي (ذاك عمل
 * resolve_taxonomy_selection/resolveSelection)، فقط من دلالة "أُرسل أم لا".
 */
export function mergeTaxonomySelection(
  input: {
    pillarSlug?: string | null | undefined;
    groupSlug?: string | null | undefined;
    subServiceSlug?: string | null | undefined;
  },
  existing: TaxonomySelectionSlugs,
): TaxonomySelectionSlugs {
  const pillarGiven = input.pillarSlug !== undefined;
  const groupGiven = input.groupSlug !== undefined;
  const subGiven = input.subServiceSlug !== undefined;

  const pillarSlug = pillarGiven ? input.pillarSlug || null : existing.pillarSlug;
  const groupSlug = groupGiven ? input.groupSlug || null : pillarGiven ? null : existing.groupSlug;
  const subServiceSlug = subGiven
    ? input.subServiceSlug || null
    : groupGiven || pillarGiven
      ? null
      : existing.subServiceSlug;

  return { pillarSlug, groupSlug, subServiceSlug };
}
