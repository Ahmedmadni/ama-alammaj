/**
 * تصنيفات المقالات — مصدر واحد للحقيقة.
 *
 * التصنيفات الستة تصنيف تحريري للمدونة (لا تتغير)، وكل تصنيف مرتبط بأحد
 * الخدمات الرئيسية الثلاث الحالية عبر serviceId — عدة تصنيفات قد تُشير إلى
 * نفس الخدمة (علاقة N:1)، فلا تنشأ تصنيفات لا تقود إلى خدمة قائمة. حقل
 * التصنيف في لوحة التحكم نصّي حر، لذلك يحمل كل تصنيف قائمة `aliases` تستوعب
 * الصياغات المكتوبة يدويًا (مثل عنوان الخدمة الكامل) وتُطابقها بالتصنيف
 * الصحيح دون تعديل البيانات المخزّنة.
 */
export type ArticleCategory = {
  /** جزء المسار في /blog/category/$slug */
  slug: string;
  /** التسمية المعروضة والمخزّنة في articles.category */
  label: string;
  /** معرّف الخدمة الرئيسية المقابلة (slug من جدول services) — قد يتشارك أكثر من تصنيف نفس المعرّف */
  serviceId: string;
  /** وصف الميتا لصفحة أرشيف التصنيف */
  description: string;
  /** صياغات بديلة قد تُكتب يدويًا في لوحة التحكم */
  aliases: string[];
};

export const articleCategories: ArticleCategory[] = [
  {
    slug: "startups",
    label: "الشركات الناشئة",
    serviceId: "admin-operations-support",
    description:
      "مقالات تساعد المؤسسين على تحويل الفكرة إلى مشروع منظم: ترتيب الأولويات، بناء الهوية، وخطوات الانطلاق الأولى.",
    aliases: ["حلول الشركات الناشئة", "الشركات الناشئه"],
  },
  {
    slug: "digital",
    label: "الحلول الرقمية",
    serviceId: "ai-digital-solutions",
    description:
      "مقالات عن بناء الحضور الرقمي: المواقع والمتاجر الإلكترونية وتجربة المستخدم وما يجعل الموقع يخدم المبيعات فعليًا.",
    aliases: ["الحلول الرقمية (موقع/متجر)", "الحلول الرقميه"],
  },
  {
    slug: "marketing",
    label: "التسويق والنمو",
    serviceId: "marketing-market-research",
    description:
      "مقالات عن جذب العملاء وبناء خطة تسويقية واضحة وقياس النتائج، بما يناسب ميزانيات المنشآت الصغيرة والناشئة.",
    aliases: ["حلول التسويق والنمو", "التسويق", "التسويق وأبحاث السوق"],
  },
  {
    slug: "ops",
    label: "التنظيم والتشغيل",
    serviceId: "admin-operations-support",
    description:
      "مقالات عن ترتيب الإجراءات الداخلية وتنظيم العمليات اليومية ورفع كفاءة التشغيل في المنشآت القائمة.",
    aliases: ["دعم التنظيم والتشغيل", "التنظيم و التشغيل", "الدعم الإداري والتشغيلي"],
  },
  {
    slug: "systems",
    label: "البرامج والأنظمة",
    serviceId: "ai-digital-solutions",
    description:
      "مقالات تساعدك على اختيار البرامج والأنظمة المناسبة لمشروعك وتطبيقها دون تعقيد أو تكاليف زائدة.",
    aliases: ["الأنظمة والبرامج", "البرامج و الأنظمة"],
  },
  {
    slug: "teams",
    label: "الكفاءات والفرق",
    serviceId: "admin-operations-support",
    description:
      "مقالات عن بناء الفريق المناسب وتنظيم الأدوار وتطوير الكفاءات بما يدعم نمو المشروع.",
    aliases: ["الكفاءات و الفرق", "الفرق والكفاءات"],
  },
];

/** توحيد النص قبل المقارنة: مسافات زائدة وتاء مربوطة/هاء وألف بأشكالها. */
function normalize(value: string): string {
  return value
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/^ال/, "");
}

export const categoryBySlug = (slug: string): ArticleCategory | undefined =>
  articleCategories.find((c) => c.slug === slug);

/** تصنيف المقالات المقابل لخدمة معيّنة (id من solutions/services)، إن وُجد. */
export const categoryForService = (serviceId: string): ArticleCategory | undefined =>
  articleCategories.find((c) => c.serviceId === serviceId);

/** كل تصنيفات المقالات المرتبطة بخدمة معيّنة — علاقة N:1 (عدة تصنيفات لخدمة واحدة). */
export const categoriesForService = (serviceId: string): ArticleCategory[] =>
  articleCategories.filter((c) => c.serviceId === serviceId);

/** كل الصياغات المقبولة لجميع تصنيفات خدمة معيّنة مجتمعة — لاستعلام المقالات ذات الصلة بالخدمة. */
export const labelsForService = (serviceId: string): string[] =>
  categoriesForService(serviceId).flatMap(labelsForCategory);

/** يطابق قيمة articles.category المخزّنة بالتصنيف المعرّف، أو undefined. */
export function categoryForLabel(value: string): ArticleCategory | undefined {
  if (!value.trim()) return undefined;
  const target = normalize(value);
  return articleCategories.find(
    (c) => normalize(c.label) === target || c.aliases.some((alias) => normalize(alias) === target),
  );
}

/** كل الصياغات المقبولة لتصنيف واحد — تُستخدم في استعلام قاعدة البيانات. */
export const labelsForCategory = (c: ArticleCategory): string[] => [c.label, ...c.aliases];
