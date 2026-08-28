import { describe, expect, it } from "bun:test";
import { legacyServiceToSelection } from "./service-request";
import { mergeRequestPrefill } from "@/lib/request-prefill";
import { SERVICE_TAXONOMY, resolveSelection } from "@/data/service-taxonomy";

describe("legacyServiceToSelection", () => {
  it("maps an old pillar-string ?service= value directly to its pillar", () => {
    expect(legacyServiceToSelection("الدعم الإداري والتشغيلي")?.pillarSlug).toBe(
      "admin-operations-support",
    );
    expect(legacyServiceToSelection("التسويق وأبحاث السوق")?.pillarSlug).toBe(
      "marketing-market-research",
    );
    expect(legacyServiceToSelection("الذكاء الاصطناعي والحلول الرقمية")?.pillarSlug).toBe(
      "ai-digital-solutions",
    );
  });

  it("maps every old flat sub-service title to a real, resolvable node in the new taxonomy", () => {
    const legacyTitles = [
      "حلول الشركات الناشئة",
      "الحلول الرقمية",
      "حلول التسويق والنمو",
      "دعم التنظيم والتشغيل",
      "البرامج والأنظمة",
      "الكفاءات والفرق",
    ];
    for (const title of legacyTitles) {
      const mapped = legacyServiceToSelection(title);
      expect(mapped).toBeDefined();
      const resolved = resolveSelection(
        SERVICE_TAXONOMY,
        mapped!.pillarSlug,
        mapped!.groupSlug,
        mapped!.subServiceSlug,
      );
      expect(resolved?.pillar).toBeDefined();
    }
  });

  it("returns undefined for a value that matches nothing old or new", () => {
    expect(legacyServiceToSelection("خدمة غير موجودة إطلاقًا")).toBeUndefined();
  });
});

describe("authenticated request prefill", () => {
  const blank = {
    name: "",
    phone: "",
    email: "",
    company: "",
    pillarSlug: "pillar",
    groupSlug: "group",
    subServiceSlug: "service",
    stage: "",
    budget: "",
    message: "",
  };

  it("fills contact fields from the authenticated user and customer profile", () => {
    expect(
      mergeRequestPrefill(
        blank,
        { name: "Customer", phone: "+966500000000", email: "user@example.com", company: "AMA" },
        new Set(),
      ),
    ).toMatchObject({
      name: "Customer",
      phone: "+966500000000",
      email: "user@example.com",
      company: "AMA",
    });
  });

  it("never overwrites fields already entered or touched by the user", () => {
    const current = { ...blank, name: "Manual name" };
    const result = mergeRequestPrefill(
      current,
      { name: "Profile name", phone: "+966500000000", email: "account@example.com" },
      new Set(["email"] as const),
    );
    expect(result.name).toBe("Manual name");
    expect(result.email).toBe("");
    expect(result.phone).toBe("+966500000000");
  });
});
