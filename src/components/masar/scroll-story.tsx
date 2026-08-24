import { useEffect, useRef, useState, type RefObject } from "react";
import { useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";

/**
 * تُستخدم لتفعيل تجارب "sticky scroll storytelling" على سطح المكتب فقط —
 * التمرير الطبيعي المكدَّس يبقى الافتراضي على الجوال واللوحي (راجع طلب
 * العميل: لا نسخ نفس تأثير سطح المكتب على الجوال). تستمع لتغيّر عرض
 * الشاشة عبر matchMedia (لا مستمع تمرير)، فتكلفتها لمرة واحدة فقط.
 */
export function useIsDesktop(minWidth = 1024) {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(`(min-width: ${minWidth}px)`);
    const update = () => setIsDesktop(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [minWidth]);
  return isDesktop;
}

/** true إذا وجب تعطيل قصص التمرير المثبّتة (تفضيل تقليل الحركة، أو جهاز غير مكتبي). */
export function useScrollStoryEnabled(minWidth = 1024) {
  const isDesktop = useIsDesktop(minWidth);
  const prefersReducedMotion = useReducedMotion();
  return isDesktop && !prefersReducedMotion;
}

/**
 * يربط تقدّم التمرير عبر عنصر طويل (trackRef) بفهرس خطوة نشطة من stepCount.
 * التقدّم نفسه (scrollYProgress) قيمة حركة خام لا تُسبّب إعادة رسم React —
 * فقط عبور حدود الفهرس الصحيح يُحدّث حالة React (عبر useMotionValueEvent)،
 * بدل تحديث الحالة على كل بكسل تمرير.
 */
export function useScrollStoryIndex(trackRef: RefObject<HTMLElement | null>, stepCount: number) {
  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });
  const [activeIndex, setActiveIndex] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = Math.min(stepCount - 1, Math.max(0, Math.floor(v * stepCount)));
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  });

  return { scrollYProgress, activeIndex };
}
