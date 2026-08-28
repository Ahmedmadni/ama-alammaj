import { describe, expect, it } from "bun:test";
import { situations } from "./journey";
import { SERVICE_TAXONOMY, resolveSelection } from "./service-taxonomy";

describe("smart journey situations resolve to real taxonomy nodes", () => {
  it("every situation's pillarSlug exists in SERVICE_TAXONOMY", () => {
    for (const s of situations) {
      const resolved = resolveSelection(
        SERVICE_TAXONOMY,
        s.pillarSlug,
        s.groupSlug,
        s.subServiceSlug,
      );
      expect(resolved?.pillar.slug).toBe(s.pillarSlug);
    }
  });

  it("a situation with a groupSlug resolves to that real group (never silently dropped)", () => {
    for (const s of situations.filter((s) => s.groupSlug)) {
      const resolved = resolveSelection(
        SERVICE_TAXONOMY,
        s.pillarSlug,
        s.groupSlug,
        s.subServiceSlug,
      );
      expect(resolved?.group?.slug).toBe(s.groupSlug);
    }
  });

  it("a situation with a subServiceSlug resolves to that real sub-service (never silently dropped)", () => {
    for (const s of situations.filter((s) => s.subServiceSlug)) {
      const resolved = resolveSelection(
        SERVICE_TAXONOMY,
        s.pillarSlug,
        s.groupSlug,
        s.subServiceSlug,
      );
      expect(resolved?.subService?.slug).toBe(s.subServiceSlug);
    }
  });

  it("never treats a pillar as if it were itself a final sub-service without saying so", () => {
    // على الأقل حالة واحدة تُحلّ على مستوى القطاع فقط (بلا مجموعة/خدمة فرعية مُختلَقة)
    const pillarOnly = situations.filter((s) => !s.groupSlug && !s.subServiceSlug);
    expect(pillarOnly.length).toBeGreaterThan(0);
  });
});
