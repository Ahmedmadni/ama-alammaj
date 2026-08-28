import { describe, expect, it } from "bun:test";
import {
  computeFloatingBottom,
  FLOATING_DEFAULT_BOTTOM,
  FLOATING_SAFE_GAP,
} from "./floating-contact";

describe("computeFloatingBottom", () => {
  it("returns the default bottom when no barrier is in view", () => {
    expect(computeFloatingBottom(800, [null, null])).toBe(FLOATING_DEFAULT_BOTTOM);
    expect(computeFloatingBottom(800, [900, 850])).toBe(FLOATING_DEFAULT_BOTTOM);
  });

  it("clears the footer when it enters the viewport", () => {
    const footerTop = 780;
    const viewportHeight = 800;
    expect(computeFloatingBottom(viewportHeight, [footerTop, null])).toBe(
      viewportHeight - footerTop + FLOATING_SAFE_GAP,
    );
  });

  it("clears the privacy consent banner even when the footer is out of view (the production bug)", () => {
    // شريط الخصوصية ثابت بالقرب من أسفل الشاشة لأي زائر جديد لم يحسم
    // اختياره بعد، بصرف النظر عن مدى التمرير أو وجود الفوتر في العرض.
    const viewportHeight = 844;
    const consentTop = 780;
    expect(computeFloatingBottom(viewportHeight, [null, consentTop])).toBe(
      viewportHeight - consentTop + FLOATING_SAFE_GAP,
    );
    expect(computeFloatingBottom(viewportHeight, [null, consentTop])).toBeGreaterThan(
      FLOATING_DEFAULT_BOTTOM,
    );
  });

  it("picks whichever barrier requires the larger clearance", () => {
    const viewportHeight = 900;
    // شريط الخصوصية أعلى حافة (أقرب لأعلى الشاشة) من الفوتر هنا، فيحتاج
    // مساحة أكبر ليبقى الزر فوقهما معًا دون تداخل مع أي منهما.
    const footerTop = 850;
    const consentTop = 800;
    const result = computeFloatingBottom(viewportHeight, [footerTop, consentTop]);
    expect(result).toBe(viewportHeight - consentTop + FLOATING_SAFE_GAP);
    expect(result).toBeGreaterThan(viewportHeight - footerTop + FLOATING_SAFE_GAP);
  });

  it("never returns less than the default bottom", () => {
    expect(computeFloatingBottom(800, [10, 5])).toBeGreaterThanOrEqual(FLOATING_DEFAULT_BOTTOM);
  });
});
