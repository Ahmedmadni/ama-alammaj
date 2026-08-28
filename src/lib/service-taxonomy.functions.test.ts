import { describe, expect, it } from "bun:test";
import { isCompleteTaxonomy, resolvedPillarImage } from "./service-taxonomy.functions";
import { SERVICE_TAXONOMY } from "@/data/service-taxonomy";

describe("resolvedPillarImage", () => {
  it("falls back to the slug-specific bundled asset when the DB image is null", () => {
    for (const p of SERVICE_TAXONOMY) {
      expect(resolvedPillarImage(null, p.slug)).toBe(p.image);
    }
  });

  it("falls back to the slug-specific bundled asset when the DB image is an invalid/empty value", () => {
    for (const p of SERVICE_TAXONOMY) {
      expect(resolvedPillarImage("", p.slug)).toBe(p.image);
      expect(resolvedPillarImage("/assets/solution-ops.jpg", p.slug)).toBe(p.image);
      expect(resolvedPillarImage("not-a-url", p.slug)).toBe(p.image);
    }
  });

  it("uses a real DB image only when it is a publicly reachable http(s) URL", () => {
    expect(resolvedPillarImage("https://cdn.example.com/ops.jpg", "admin-operations-support")).toBe(
      "https://cdn.example.com/ops.jpg",
    );
  });

  it("the 3 fallback pillar images are distinct", () => {
    const images = SERVICE_TAXONOMY.map((p) => resolvedPillarImage(null, p.slug));
    expect(new Set(images).size).toBe(images.length);
    expect(images.length).toBe(3);
  });
});

describe("isCompleteTaxonomy", () => {
  it("accepts the exact approved 3/7/20 static taxonomy", () => {
    expect(isCompleteTaxonomy(SERVICE_TAXONOMY)).toBe(true);
  });

  it("rejects a taxonomy missing sub-services (19 of 20)", () => {
    const truncated = SERVICE_TAXONOMY.map((p, i) =>
      i === 0
        ? {
            ...p,
            groups: p.groups.map((g, gi) =>
              gi === 0 ? { ...g, subServices: g.subServices.slice(1) } : g,
            ),
          }
        : p,
    );
    expect(isCompleteTaxonomy(truncated)).toBe(false);
  });

  it("rejects a taxonomy with only 3 pillars and 1 sub-service total", () => {
    const sparse = SERVICE_TAXONOMY.map((p) => ({
      ...p,
      groups: p.groups.map((g, gi) =>
        gi === 0 ? { ...g, subServices: g.subServices.slice(0, 1) } : g,
      ),
    }));
    expect(isCompleteTaxonomy(sparse)).toBe(false);
  });

  it("rejects a wrong group/sub-service relationship (sub-service moved to the wrong group)", () => {
    const [p0, p1, p2] = SERVICE_TAXONOMY;
    const misplaced = [
      {
        ...p0!,
        groups: [
          { ...p0!.groups[0]!, subServices: p0!.groups[0]!.subServices.slice(1) },
          {
            ...p0!.groups[1]!,
            subServices: [...p0!.groups[1]!.subServices, p0!.groups[0]!.subServices[0]!],
          },
        ],
      },
      p1,
      p2,
    ];
    expect(isCompleteTaxonomy(misplaced)).toBe(false);
  });

  it("rejects a taxonomy with the wrong number of pillars", () => {
    expect(isCompleteTaxonomy(SERVICE_TAXONOMY.slice(0, 2))).toBe(false);
  });
});
