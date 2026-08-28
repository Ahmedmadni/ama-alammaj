import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import {
  SERVICE_TAXONOMY,
  type ServicePillarTaxonomy,
  type ServiceGroupTaxonomy,
  type SubServiceTaxonomy,
} from "@/data/service-taxonomy";

type PillarRow = {
  id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  image: string | null;
  sort_order: number;
};
type GroupRow = {
  id: string;
  pillar_id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  sort_order: number;
};
type SubServiceRow = {
  id: string;
  group_id: string;
  slug: string;
  title_ar: string;
  title_en: string;
  short_desc_ar: string;
  short_desc_en: string;
  is_selectable: boolean;
  sort_order: number;
};

/**
 * صورة القطاع النهائية: قيمة القاعدة فقط إن كانت رابطًا عامًا فعليًا
 * (http/https) — أي مسار زائف من نوع "/assets/..." (لم يُعد يُطابق شيئًا
 * حقيقيًا بعد تجميع Vite) يُرفض — وإلا صورة هذا القطاع المجمَّعة بالـ slug
 * نفسه تحديدًا، لا صورة قطاع آخر مطلقًا.
 */
export function resolvedPillarImage(dbImage: string | null | undefined, slug: string): string {
  const fallback = SERVICE_TAXONOMY.find((sp) => sp.slug === slug)?.image ?? "";
  if (dbImage && /^https?:\/\//.test(dbImage.trim())) return dbImage.trim();
  return fallback;
}

/**
 * يتحقق أن التصنيف المُجمَّع من القاعدة يطابق الشكل المعتمد تمامًا (نفس عدد
 * ونفس أسماء القطاعات/المجموعات/الخدمات الفرعية ونفس علاقة الانتماء)،
 * بالمقارنة مع SERVICE_TAXONOMY نفسه — لا أعداد مكرَّرة يدويًا. أي هجرة
 * جزئية أو علاقة خاطئة (مجموعة تحت قطاع خطأ، خدمة فرعية تحت مجموعة خطأ)
 * تفشل هذا الفحص، فلا يُعرض كتالوج منقوص أو مشوَّه أبدًا.
 */
export function isCompleteTaxonomy(assembled: readonly ServicePillarTaxonomy[]): boolean {
  if (assembled.length !== SERVICE_TAXONOMY.length) return false;
  for (const expectedPillar of SERVICE_TAXONOMY) {
    const actualPillar = assembled.find((p) => p.slug === expectedPillar.slug);
    if (!actualPillar) return false;
    if (actualPillar.groups.length !== expectedPillar.groups.length) return false;
    for (const expectedGroup of expectedPillar.groups) {
      const actualGroup = actualPillar.groups.find((g) => g.slug === expectedGroup.slug);
      if (!actualGroup) return false;
      if (actualGroup.subServices.length !== expectedGroup.subServices.length) return false;
      for (const expectedSub of expectedGroup.subServices) {
        if (!actualGroup.subServices.some((s) => s.slug === expectedSub.slug)) return false;
      }
    }
  }
  return true;
}

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) {
          h.delete("Authorization");
        }
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

/**
 * يجمع صفوف القاعدة المسطّحة الثلاثة (pillars/groups/sub_services) في
 * الهيكل المتداخل Pillar → Group → Sub-service. عند أي خلل — خطأ اتصال،
 * جدول لم يُهاجَر بعد، أو عدد قطاعات غير 3 (بيانات غير مكتملة) — يعود
 * الاحتياط الثابت المطابق للتصنيف المعتمد نفسه، لا الكتالوج القديم المسطّح
 * (startups/digital/marketing/ops/systems/teams) الذي لم يعد الواجهة
 * التجارية الصحيحة.
 */
export async function fetchServiceTaxonomy(): Promise<readonly ServicePillarTaxonomy[]> {
  try {
    const supabase = publicClient();
    const [pillarsRes, groupsRes, subServicesRes] = await Promise.all([
      supabase
        .from("service_pillars")
        .select("id, slug, title_ar, title_en, description_ar, description_en, image, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("service_groups")
        .select("id, pillar_id, slug, title_ar, title_en, sort_order")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("sub_services")
        .select(
          "id, group_id, slug, title_ar, title_en, short_desc_ar, short_desc_en, is_selectable, sort_order",
        )
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ]);

    if (pillarsRes.error || groupsRes.error || subServicesRes.error) return SERVICE_TAXONOMY;
    const pillarRows = (pillarsRes.data ?? []) as PillarRow[];
    const groupRows = (groupsRes.data ?? []) as GroupRow[];
    const subRows = (subServicesRes.data ?? []) as SubServiceRow[];

    const assembled: ServicePillarTaxonomy[] = pillarRows.map((p) => {
      const groups: ServiceGroupTaxonomy[] = groupRows
        .filter((g) => g.pillar_id === p.id)
        .map((g) => {
          const subServices: SubServiceTaxonomy[] = subRows
            .filter((s) => s.group_id === g.id)
            .map((s) => ({
              slug: s.slug,
              titleAr: s.title_ar,
              titleEn: s.title_en,
              shortDescAr: s.short_desc_ar,
              shortDescEn: s.short_desc_en,
              isSelectable: s.is_selectable,
              sortOrder: s.sort_order,
            }));
          return {
            slug: g.slug,
            titleAr: g.title_ar,
            titleEn: g.title_en,
            sortOrder: g.sort_order,
            subServices,
          };
        });
      return {
        slug: p.slug,
        titleAr: p.title_ar,
        titleEn: p.title_en,
        descriptionAr: p.description_ar,
        descriptionEn: p.description_en,
        image: resolvedPillarImage(p.image, p.slug),
        sortOrder: p.sort_order,
        groups,
      };
    });

    // تصنيف جزئي أو مشوَّه (هجرة لم تكتمل، أو علاقة خاطئة) أخطر من عدم وجود
    // شيء — نعود دومًا للثابت المعتمد بدل عرض كتالوج منقوص.
    if (!isCompleteTaxonomy(assembled)) return SERVICE_TAXONOMY;

    return assembled;
  } catch {
    return SERVICE_TAXONOMY;
  }
}

export const listServiceTaxonomy = createServerFn({ method: "GET" }).handler(fetchServiceTaxonomy);
