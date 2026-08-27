import { solutions, type Solution } from "@/data/site";

/**
 * الخدمات — تُدار من لوحة التحكم وتُخزَّن في قاعدة البيانات.
 * تُدمج بيانات القاعدة فوق المحتوى الثابت الحالي (solutions) حسب الـ slug:
 * أي حقل فارغ في القاعدة يُكمَّل من المحتوى الثابت، فتبقى الصفحات الحالية
 * كما هي بصريًا مع إمكانية التعديل من اللوحة وإضافة خدمات جديدة.
 */
export type ServiceRow = {
  id: string;
  slug: string;
  title: string;
  short_desc: string;
  intro: string | null;
  icon: string;
  image: string | null;
  category: string;
  includes: string[];
  outcomes: string[];
  cta_label: string | null;
  cta_url: string | null;
  is_active: boolean;
  show_homepage: boolean;
  sort_order: number;
};

/** الشكل الذي تستهلكه واجهات العرض (متوافق مع بطاقة/صفحة الحل الحالية). */
export type Service = Omit<Solution, "defaultCtaLabel"> & {
  dbId: string;
  category: string;
  order: number;
  showHomepage: boolean;
  ctaLabel: string | null;
  ctaUrl: string | null;
};

const staticBySlug = new Map(solutions.map((s) => [s.id, s]));
const fallbackImage = solutions[0]?.image ?? "";

/** يدمج صف القاعدة فوق المحتوى الثابت المطابق للـ slug. */
export function mergeService(row: ServiceRow): Service {
  const base = staticBySlug.get(row.slug);
  return {
    id: row.slug,
    title: row.title || base?.title || row.slug,
    desc: row.short_desc || base?.desc || "",
    icon: row.icon || base?.icon || "layers",
    image: row.image || base?.image || fallbackImage,
    intro: row.intro || base?.intro || row.short_desc || "",
    includes: row.includes.length ? row.includes : (base?.includes ?? []),
    outcomes: row.outcomes.length ? row.outcomes : (base?.outcomes ?? []),
    dbId: row.id,
    category: row.category,
    order: row.sort_order,
    showHomepage: row.show_homepage,
    ctaLabel: row.cta_label || base?.defaultCtaLabel || null,
    ctaUrl: row.cta_url,
  };
}

export function sortServices(list: Service[]): Service[] {
  return [...list].sort((a, b) => a.order - b.order);
}

/** احتياطي عند تعذّر الوصول للقاعدة: المحتوى الثابت الحالي. */
export function staticServices(): Service[] {
  return solutions.map((s, i) => ({
    ...s,
    dbId: s.id,
    category: "",
    order: i + 1,
    showHomepage: true,
    ctaLabel: s.defaultCtaLabel,
    ctaUrl: null,
  }));
}
