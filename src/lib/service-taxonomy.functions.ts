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
    if (pillarRows.length !== 3) return SERVICE_TAXONOMY;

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
        // صورة القطاع من القاعدة، وإلا نظيرتها الثابتة لهذا القطاع تحديدًا
        // بالـ slug نفسه (لا صورة قطاع آخر مطلقًا) — احتياط أخير فارغ فقط.
        image: p.image || SERVICE_TAXONOMY.find((sp) => sp.slug === p.slug)?.image || "",
        sortOrder: p.sort_order,
        groups,
      };
    });

    const totalSubServices = assembled.reduce(
      (n, p) => n + p.groups.reduce((gn, g) => gn + g.subServices.length, 0),
      0,
    );
    // بيانات جزئية (خطوة هجرة لم تكتمل) أخطر من عدم وجود شيء — نعود للثابت.
    if (totalSubServices === 0) return SERVICE_TAXONOMY;

    return assembled;
  } catch {
    return SERVICE_TAXONOMY;
  }
}

export const listServiceTaxonomy = createServerFn({ method: "GET" }).handler(fetchServiceTaxonomy);
