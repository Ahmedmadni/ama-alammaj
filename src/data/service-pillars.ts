import { serviceOptions } from "@/data/site";
import type { Service } from "@/data/services";

/**
 * الفئات التنظيمية الثلاث (Pillars) لصفحة /solutions — مطابقة حرفيًا لخيارات
 * الخدمة الثلاثة المستخدمة أصلًا في نموذج طلب الخدمة (site.ts:serviceOptions)،
 * حتى لا يظهر تصنيف ثالث مختلف بين نموذج الطلب وصفحة الحلول. هذه فئات عرض
 * وتنظيم فقط — لا تُستبدل بها الخدمات الفرعية الفعلية (6 خدمات حالية)، بل
 * تُستخدم لتجميعها في تبويبات.
 *
 * الخدمات الفرعية الست الحالية (من services seed + data/site.ts) مُوزَّعة هنا
 * حسب طبيعة كل خدمة، دون حذف أو إعادة تسمية أي خدمة فعلية:
 *  - startups (حلول الشركات الناشئة) و ops (دعم التنظيم والتشغيل) و
 *    teams (الكفاءات والفرق) ← دعم إداري/تشغيلي بطبيعتها (تنظيم، هيكلة، فريق).
 *  - marketing (حلول التسويق والنمو) ← تسويق وأبحاث سوق مباشرة.
 *  - digital (الحلول الرقمية) و systems (البرامج والأنظمة) ← رقمية/تقنية.
 */
export type ServicePillar = {
  id: string;
  label: string;
  slugs: readonly string[];
  /** لون تمييز محدود لشارة الأيقونة داخل بطاقة الخدمة — تنويع بصري بلا خروج عن الهوية. */
  accentChip: string;
};

export const SERVICE_PILLARS: readonly ServicePillar[] = [
  {
    id: "ops-support",
    label: serviceOptions[0]!,
    slugs: ["startups", "ops", "teams"],
    accentChip: "bg-sky text-primary",
  },
  {
    id: "marketing",
    label: serviceOptions[1]!,
    slugs: ["marketing"],
    accentChip: "bg-growth/15 text-growth",
  },
  {
    id: "digital-ai",
    label: serviceOptions[2]!,
    slugs: ["digital", "systems"],
    accentChip: "bg-primary text-primary-foreground",
  },
];

export function pillarForService(serviceId: string): ServicePillar | undefined {
  return SERVICE_PILLARS.find((p) => p.slugs.includes(serviceId));
}

export type PillarGroup = { pillar: ServicePillar; services: Service[] };

/**
 * يجمّع الخدمات الفعلية داخل الأعمدة الثلاثة. خدمة بلا فئة مطابقة (slug جديد
 * أضيف من لوحة التحكم ولم يُصنَّف بعد) تدخل ضمن أول فئة كاحتياط بصري — بدل أن
 * تختفي من الصفحة كليًا.
 */
export function groupServicesByPillar(services: Service[]): PillarGroup[] {
  const groups: PillarGroup[] = SERVICE_PILLARS.map((pillar) => ({ pillar, services: [] }));
  for (const s of services) {
    const pillar = pillarForService(s.id);
    const group = pillar ? groups.find((g) => g.pillar.id === pillar.id) : groups[0];
    group?.services.push(s);
  }
  return groups.filter((g) => g.services.length > 0);
}
