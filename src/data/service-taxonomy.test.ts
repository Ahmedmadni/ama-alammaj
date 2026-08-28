import { describe, expect, it } from "bun:test";
import {
  SERVICE_TAXONOMY,
  pillarBySlug,
  groupBySlug,
  subServiceBySlug,
  findSubServiceAnywhere,
  resolveSelection,
  mergeTaxonomySelection,
  type TaxonomySelectionSlugs,
} from "./service-taxonomy";

describe("SERVICE_TAXONOMY counts", () => {
  it("has exactly 3 pillars", () => {
    expect(SERVICE_TAXONOMY.length).toBe(3);
  });

  it("has exactly 7 service groups across all pillars", () => {
    const total = SERVICE_TAXONOMY.reduce((n, p) => n + p.groups.length, 0);
    expect(total).toBe(7);
  });

  it("has exactly 20 sub-services across all groups", () => {
    const total = SERVICE_TAXONOMY.reduce(
      (n, p) => n + p.groups.reduce((gn, g) => gn + g.subServices.length, 0),
      0,
    );
    expect(total).toBe(20);
  });

  it("matches the approved per-pillar group/sub-service breakdown (2/6, 2/6, 3/8)", () => {
    const breakdown = SERVICE_TAXONOMY.map((p) => ({
      groups: p.groups.length,
      subServices: p.groups.reduce((n, g) => n + g.subServices.length, 0),
    }));
    expect(breakdown).toEqual([
      { groups: 2, subServices: 6 },
      { groups: 2, subServices: 6 },
      { groups: 3, subServices: 8 },
    ]);
  });
});

describe("SERVICE_TAXONOMY relationships", () => {
  it("has the 3 approved, unchanged pillar route slugs", () => {
    expect(SERVICE_TAXONOMY.map((p) => p.slug)).toEqual([
      "admin-operations-support",
      "marketing-market-research",
      "ai-digital-solutions",
    ]);
  });

  it("has no duplicate pillar slugs", () => {
    const slugs = SERVICE_TAXONOMY.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("has no duplicate group slugs within the same pillar", () => {
    for (const pillar of SERVICE_TAXONOMY) {
      const slugs = pillar.groups.map((g) => g.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });

  it("has no duplicate sub-service slugs anywhere (they are globally unique)", () => {
    const slugs = SERVICE_TAXONOMY.flatMap((p) =>
      p.groups.flatMap((g) => g.subServices.map((s) => s.slug)),
    );
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.length).toBe(20);
  });

  it("gives every pillar, group, and sub-service both AR and EN titles", () => {
    for (const pillar of SERVICE_TAXONOMY) {
      expect(pillar.titleAr.length).toBeGreaterThan(0);
      expect(pillar.titleEn.length).toBeGreaterThan(0);
      for (const group of pillar.groups) {
        expect(group.titleAr.length).toBeGreaterThan(0);
        expect(group.titleEn.length).toBeGreaterThan(0);
        for (const sub of group.subServices) {
          expect(sub.titleAr.length).toBeGreaterThan(0);
          expect(sub.titleEn.length).toBeGreaterThan(0);
        }
      }
    }
  });
});

describe("pillar images", () => {
  it("gives the 3 pillars distinct image assets", () => {
    const images = SERVICE_TAXONOMY.map((p) => p.image);
    expect(new Set(images).size).toBe(3);
  });

  it("never falls back to another pillar's image (every pillar has its own truthy image)", () => {
    for (const pillar of SERVICE_TAXONOMY) {
      expect(pillar.image).toBeTruthy();
    }
  });
});

describe("lookup helpers", () => {
  it("pillarBySlug finds an existing pillar and returns undefined for an unknown slug", () => {
    expect(pillarBySlug("admin-operations-support")?.slug).toBe("admin-operations-support");
    expect(pillarBySlug("not-a-real-pillar")).toBeUndefined();
  });

  it("groupBySlug finds a group scoped to its pillar", () => {
    const group = groupBySlug("admin-operations-support", "institutional-structuring");
    expect(group?.titleAr).toBe("الهيكلة والتطوير المؤسسي");
    expect(groupBySlug("marketing-market-research", "institutional-structuring")).toBeUndefined();
  });

  it("subServiceBySlug finds a sub-service scoped to its pillar and group", () => {
    const sub = subServiceBySlug(
      "ai-digital-solutions",
      "systems-digital-infrastructure",
      "systems-integration",
    );
    expect(sub?.titleAr).toBe("تكامل وربط الأنظمة");
  });

  it("findSubServiceAnywhere locates a sub-service without knowing its pillar/group", () => {
    const found = findSubServiceAnywhere("app-development");
    expect(found?.pillar.slug).toBe("ai-digital-solutions");
    expect(found?.group.slug).toBe("software-digital-experiences");
    expect(found?.sub.slug).toBe("app-development");
    expect(findSubServiceAnywhere("does-not-exist")).toBeUndefined();
  });
});

describe("resolveSelection", () => {
  it("resolves to the most specific node when all three levels are given", () => {
    const r = resolveSelection(
      SERVICE_TAXONOMY,
      "marketing-market-research",
      "marketing-execution",
      "campaign-management",
    );
    expect(r?.pillar.slug).toBe("marketing-market-research");
    expect(r?.group?.slug).toBe("marketing-execution");
    expect(r?.subService?.slug).toBe("campaign-management");
  });

  it("resolves to the group when no sub-service is given", () => {
    const r = resolveSelection(
      SERVICE_TAXONOMY,
      "ai-digital-solutions",
      "systems-digital-infrastructure",
    );
    expect(r?.group?.slug).toBe("systems-digital-infrastructure");
    expect(r?.subService).toBeUndefined();
  });

  it("resolves to the pillar alone when no group is given", () => {
    const r = resolveSelection(SERVICE_TAXONOMY, "admin-operations-support");
    expect(r?.pillar.slug).toBe("admin-operations-support");
    expect(r?.group).toBeUndefined();
  });

  it("returns undefined for an unknown pillar slug", () => {
    expect(resolveSelection(SERVICE_TAXONOMY, "not-a-real-pillar")).toBeUndefined();
  });

  it("does not resolve a group/sub-service that belongs to a different pillar", () => {
    const r = resolveSelection(
      SERVICE_TAXONOMY,
      "admin-operations-support",
      "marketing-execution",
      "campaign-management",
    );
    expect(r?.pillar.slug).toBe("admin-operations-support");
    expect(r?.group).toBeUndefined();
    expect(r?.subService).toBeUndefined();
  });
});

/**
 * يُطابق حرفيًا دلالة resolve_taxonomy_selection واستخدامه داخل
 * save_lead_draft/submit_lead_draft (نفس المنطق، لغتان مختلفتان): دمج ثم
 * تحليل — حتى مع اختلاف مستوى (الطلب الخادمي لا يملك محرك تنفيذ SQL في هذه
 * البيئة)، يُثبت هذا أن دلالة "لم يُرسَل" مقابل "أُرسل لمسحه عمدًا" ومسح كل ما
 * تحت مستوى تغيّر فعليًا صحيحة، وأن أي علاقة خاطئة تُمسح لا تُحفَظ.
 */
function mergeAndResolve(
  input: {
    pillarSlug?: string | null | undefined;
    groupSlug?: string | null | undefined;
    subServiceSlug?: string | null | undefined;
  },
  existing: TaxonomySelectionSlugs,
) {
  const merged = mergeTaxonomySelection(input, existing);
  if (!merged.pillarSlug) return { pillar: undefined, group: undefined, subService: undefined };
  return resolveSelection(
    SERVICE_TAXONOMY,
    merged.pillarSlug,
    merged.groupSlug ?? undefined,
    merged.subServiceSlug ?? undefined,
  );
}

describe("mergeTaxonomySelection (cascading reset semantics)", () => {
  const existingAAA: TaxonomySelectionSlugs = {
    pillarSlug: "admin-operations-support",
    groupSlug: "institutional-structuring",
    subServiceSlug: "process-restructuring",
  };

  it("changing the pillar clears the existing group and sub-service", () => {
    const r = mergeAndResolve({ pillarSlug: "marketing-market-research" }, existingAAA);
    expect(r?.pillar?.slug).toBe("marketing-market-research");
    expect(r?.group).toBeUndefined();
    expect(r?.subService).toBeUndefined();
  });

  it("changing the group (pillar omitted) clears the existing sub-service", () => {
    const r = mergeAndResolve({ groupSlug: "office-admin-support" }, existingAAA);
    expect(r?.pillar?.slug).toBe("admin-operations-support");
    expect(r?.group?.slug).toBe("office-admin-support");
    expect(r?.subService).toBeUndefined();
  });

  it("a legacy caller omitting all taxonomy params leaves the existing selection unchanged", () => {
    const r = mergeAndResolve({}, existingAAA);
    expect(r?.pillar?.slug).toBe("admin-operations-support");
    expect(r?.group?.slug).toBe("institutional-structuring");
    expect(r?.subService?.slug).toBe("process-restructuring");
  });

  it("a new valid full selection replaces all 3 levels together", () => {
    const r = mergeAndResolve(
      {
        pillarSlug: "ai-digital-solutions",
        groupSlug: "ai-automation",
        subServiceSlug: "business-process-automation",
      },
      existingAAA,
    );
    expect(r?.pillar?.slug).toBe("ai-digital-solutions");
    expect(r?.group?.slug).toBe("ai-automation");
    expect(r?.subService?.slug).toBe("business-process-automation");
  });

  it("a mismatched child (sub-service from a different group) is cleared, not persisted", () => {
    const r = mergeAndResolve(
      {
        pillarSlug: "ai-digital-solutions",
        groupSlug: "ai-automation",
        subServiceSlug: "campaign-management", // belongs to marketing-execution, not ai-automation
      },
      existingAAA,
    );
    expect(r?.pillar?.slug).toBe("ai-digital-solutions");
    expect(r?.group?.slug).toBe("ai-automation");
    expect(r?.subService).toBeUndefined();
  });

  it("explicitly clearing the pillar (null) also clears group and sub-service", () => {
    const merged = mergeTaxonomySelection({ pillarSlug: null }, existingAAA);
    expect(merged).toEqual({ pillarSlug: null, groupSlug: null, subServiceSlug: null });
  });
});
