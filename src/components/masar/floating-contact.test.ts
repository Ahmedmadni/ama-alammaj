import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  computeFloatingBottom,
  FLOATING_DEFAULT_BOTTOM,
  FLOATING_SAFE_GAP,
} from "./floating-contact";

const source = readFileSync(join(import.meta.dir, "floating-contact.tsx"), "utf-8");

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

  it("clamps so the floating stack cannot cross the viewport's upper edge", () => {
    // حاجز قريب جدًا من أعلى الشاشة يطلب تخليصًا هائلًا، لكن المكدّس (بارتفاعه
    // الفعلي) يجب ألا يُدفع أبدًا فوق y=0.
    const viewportHeight = 700;
    const barrierTop = 10; // شبه أعلى الشاشة
    const ownHeight = 120;
    const result = computeFloatingBottom(viewportHeight, [barrierTop], ownHeight);
    expect(result).toBeLessThanOrEqual(viewportHeight - ownHeight);
    expect(result + ownHeight).toBeLessThanOrEqual(viewportHeight);
  });

  it("does not clamp when own height is unknown/zero and the required clearance still fits the viewport", () => {
    const result = computeFloatingBottom(700, [650], 0);
    expect(result).toBe(700 - 650 + FLOATING_SAFE_GAP);
  });

  for (const bp of [
    { name: "1440x900", width: 1440, height: 900 },
    { name: "1366x768", width: 1366, height: 768 },
    { name: "390x844", width: 390, height: 844 },
    { name: "320x844", width: 320, height: 844 },
  ]) {
    it(`${bp.name}: clears both real footer CTA barriers and the privacy banner, and never crosses the top edge`, () => {
      const ownHeight = 176; // ارتفاع المكدّس مفتوحًا تقريبًا (زر + واتساب + بريد)
      // لا حواجز ظاهرة بعد — القيمة الافتراضية.
      expect(computeFloatingBottom(bp.height, [null, null, null], ownHeight)).toBe(
        FLOATING_DEFAULT_BOTTOM,
      );

      // دعوتا الفوتر الحقيقيتان (footer-cta) دخلتا العرض، أعلاهما تحديدًا.
      const ctaTopDesktop = bp.height - 40;
      const ctaTopMobile = bp.height - 20;
      const withCtas = computeFloatingBottom(
        bp.height,
        [ctaTopDesktop, ctaTopMobile, null],
        ownHeight,
      );
      expect(withCtas).toBeGreaterThanOrEqual(FLOATING_DEFAULT_BOTTOM);
      expect(withCtas + ownHeight).toBeLessThanOrEqual(bp.height);

      // شريط الخصوصية أيضًا ظاهر وأعلى من الدعوتين — يجب أن يفوز، ومع ذلك لا
      // يدفع المكدّس فوق حافة الشاشة العلوية.
      const consentTop = 30;
      const withConsentToo = computeFloatingBottom(
        bp.height,
        [ctaTopDesktop, ctaTopMobile, consentTop],
        ownHeight,
      );
      expect(withConsentToo).toBeGreaterThanOrEqual(withCtas);
      expect(withConsentToo + ownHeight).toBeLessThanOrEqual(bp.height);
    });
  }
});

/**
 * ثوابت DOM/تصميم لا يمكن اختبارها بدالة خالصة بلا DOM حقيقي (لا بيئة DOM في
 * bun:test هنا) — تحقّق مباشرة من المصدر، بنفس نمط اختبارات auth.tsx.
 */
describe("FloatingContact DOM/markup invariants", () => {
  it("measures the real footer CTA barriers by data attribute, not the whole <footer>", () => {
    expect(source).toContain('[data-floating-contact-barrier="footer-cta"]');
    expect(source).not.toContain('document.querySelector("footer")');
  });

  it("still measures the privacy consent banner", () => {
    expect(source).toContain('document.getElementById("ama-privacy-consent")');
  });

  it("measures its own rendered height to clamp against the viewport's upper edge", () => {
    expect(source).toContain("containerRef.current?.getBoundingClientRect().height");
    expect(source).toContain("ResizeObserver");
  });

  it("carries a stable id for external measurement/QA", () => {
    expect(source).toContain('id="ama-floating-contact"');
  });

  it("keeps logical end-5 RTL-aware placement (not a hard-coded left/right side)", () => {
    expect(source).toContain("fixed end-5");
    expect(source).not.toMatch(/fixed\s+(left|right)-5/);
  });

  it("floating options remain WhatsApp + email only — no Request Service in the stack", () => {
    expect(source).toContain("wa.me/");
    expect(source).toContain("mailto:");
    expect(source).not.toContain('to="/request"');
  });
});
