import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import { motionDistance } from "@/lib/motion-tokens";

/**
 * قسم رئيسي واحد كبطاقة لاصقة مستقلة (sticky section card).
 *
 * على عكس التصميم السابق (مجموعة بطاقات متجاورة إجباريًا)، كل قسم هنا
 * مستقل تمامًا: لا يحتاج القسم التالي أن يكون بطاقة من النوع نفسه — أي
 * محتوى طبيعي يليه في DOM يرتفع فوقه بصريًا تلقائيًا لأنه يُرسَم بعده
 * (لا حاجة لـ z-index بين البطاقات، فكل بطاقة تتعامل فقط مع جارتها التالية
 * في التدفّق، لا مع بقية بطاقات الصفحة).
 *
 * الآلية: حاوية خارجية (wrapperRef) بارتفاع = ارتفاع المحتوى الفعلي
 * المُقاس + مسافة تثبيت PIN_PX (تبقى فيها البطاقة ثابتة بلا تغيير) + مسافة
 * تراجع/كشف ديناميكية تقارب ارتفاع البطاقة نفسها (تتراجع فيها البطاقة بينما
 * يرتفع فوقها ما يليها)، مع margin-bottom سالب بالقيمة نفسها. لذلك لا تفقد
 * البطاقة sticky بعد 160px ثابتة كما سابقًا، بل تظل مثبتة حتى يغطيها القسم
 * الصاعد بصريًا إلى قرب نهايتها، مهما اختلف ارتفاع محتواها أو النافذة.
 *
 * القياس والتفعيل بطاقة بمفردها: ResizeObserver يراقب ارتفاع محتواها
 * الفعلي (بما في ذلك نموّه لاحقًا، كفتح لوحة تفاصيل)، وتُعطَّل هذه البطاقة
 * فقط إن لم يتّسع تحت الهيدر — لا تُعطَّل بقية البطاقات المختارة في الصفحة
 * أبدًا، فكل بطاقة تستخدم نسخة مستقلة من الخطّاف.
 */

export const STICKY_TOP_PX = 96;
export const BOTTOM_GAP_PX = 28;

const PIN_PX = 110;
const MIN_COVER_PX = 160;
const COVER_BOTTOM_REVEAL_PX = 48;

/**
 * سطح مكتب فعلي — عبر matchMedia لا مستمع تمرير، فالتكلفة لمرة واحدة.
 * تبدأ false لتطابق ناتج التصيير على الخادم ثم تُرقّى بعد التركيب.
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

/** هل تُفعَّل حركات التمرير المرتبطة بالتمرير أصلًا (سطح مكتب + حركة كاملة). */
export function useScrollStoryEnabled(minWidth = 1024) {
  const isDesktop = useIsDesktop(minWidth);
  const prefersReducedMotion = useReducedMotion();
  return isDesktop && !prefersReducedMotion;
}

/**
 * سطح مكتب بارتفاع نافذة قصير (لابتوبات شائعة بدقة 1366×768 أو 1280×720) —
 * تستخدمه أقسام قد يزيد محتواها الأساسي عن المساحة المتاحة تحت الهيدر عند
 * هذه الأطوال، لتقليل الحشو الرأسي فقط (لا حذف محتوى ولا تصغير خط).
 */
export function useIsCompactDesktop() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1024px) and (max-height: 820px)");
    const update = () => setCompact(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, []);
  return compact;
}

export type StickyCardState = {
  contentRef: RefObject<HTMLDivElement | null>;
  wrapperRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  wrapperStyle: CSSProperties;
  stickyStyle: CSSProperties;
  scale: MotionValue<number>;
  y: MotionValue<number>;
  veilOpacity: MotionValue<number>;
};

/**
 * خطّاف بطاقة لاصقة واحدة. يُستدعى دون شرط (قواعد الخطّافات) حتى من مكوّنات
 * تُستخدم أحيانًا خارج سياق الرئيسية بلا تأثير حقيقي — طالما لم تُستخدم
 * قيمه في الرسم فلا تُلحَق أي مستمعات فعلية بعقدة DOM حقيقية.
 */
export function useStickySectionCard(): StickyCardState {
  const contentRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [wrapperHeight, setWrapperHeight] = useState<number | null>(null);
  const [coverDistance, setCoverDistance] = useState(0);
  // موضع بداية التثبيت على مقياس التمرير الفعلي (scrollY المطلق للمستند)،
  // لا نسبة "بداية/نهاية الهدف مقابل حدود الشاشة": تلك النسبة (عبر
  // target+offset) تحسب مدى التمرير كـ(ارتفاع الهدف - ارتفاع الشاشة)، فيصبح
  // سالبًا إن كانت البطاقة أقصر من الشاشة (شائع هنا) وتنكسر الحركة كليًا.
  // بدلًا من ذلك: يبدأ التقدم من موضع التثبيت الفعلي، ويمتد بطول PIN_PX ثم
  // مسافة التغطية الديناميكية المقاسة من البطاقة نفسها.
  const pinStartRef = useRef(0);
  const coverDistanceRef = useRef(MIN_COVER_PX);
  const isDesktop = useIsDesktop(1024);
  const prefersReducedMotion = useReducedMotion();
  const candidate = isDesktop && !prefersReducedMotion;

  useEffect(() => {
    if (!candidate) {
      setEnabled(false);
      setWrapperHeight(null);
      setCoverDistance(0);
      return;
    }
    const el = contentRef.current;
    if (!el) return;

    let frame = 0;
    const measure = () => {
      const available = window.innerHeight - STICKY_TOP_PX - BOTTOM_GAP_PX;
      const h = el.scrollHeight;
      const fits = h <= available;
      const cover = Math.max(
        MIN_COVER_PX,
        Math.min(h - COVER_BOTTOM_REVEAL_PX, available - COVER_BOTTOM_REVEAL_PX),
      );
      coverDistanceRef.current = cover;
      setEnabled(fits);
      setCoverDistance(fits ? cover : 0);
      setWrapperHeight(fits ? h + PIN_PX + cover : null);
      if (wrapperRef.current) {
        const docTop = wrapperRef.current.getBoundingClientRect().top + window.scrollY;
        pinStartRef.current = docTop - STICKY_TOP_PX;
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    schedule();
    // يراقب نمو المحتوى أيضًا (مثل فتح لوحة تفاصيل داخل القسم)، فتُعاد
    // القياس تلقائيًا بدل ترك حالة قديمة.
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [candidate]);

  // scrollY نافذة واحدة يشترك جميع منادي هذا الخطّاف في تتبّعها داخليًا عبر
  // motion/react (لا مستمع تمرير إضافي من عندنا) — قيمة حركة خام، والدالة
  // التحويلية أدناه تقرأ pinStartRef.current الأحدث في كل استدعاء، فلا حاجة
  // لإعادة إنشائها عند تغيّر القياس.
  const { scrollY } = useScroll();
  const exitProgress = useTransform(scrollY, (v) => {
    const exitStart = pinStartRef.current + PIN_PX;
    return Math.min(1, Math.max(0, (v - exitStart) / coverDistanceRef.current));
  });
  const scale = useTransform(exitProgress, [0, 1], [1, 0.985]);
  const y = useTransform(exitProgress, [0, 1], [0, motionDistance.cardExit]);
  // الخفوت يتم بحجاب معتم فوق البطاقة لا بخفض شفافيتها، فلا تصبح زجاجية
  // يظهر القسم التالي من خلالها قبل أوانه.
  const veilOpacity = useTransform(exitProgress, [0, 1], [0, 0.1]);

  const wrapperStyle: CSSProperties =
    enabled && wrapperHeight ? { height: wrapperHeight, marginBottom: -coverDistance } : {};
  const stickyStyle: CSSProperties = enabled ? { top: STICKY_TOP_PX } : {};

  return { contentRef, wrapperRef, enabled, wrapperStyle, stickyStyle, scale, y, veilOpacity };
}

/** يرسم هيكل البطاقة من حالة مُحسَبة مسبقًا — يُستخدم مباشرةً من مكوّنات تحتاج قيمة enabled لمنطقها الداخلي (كتقييد ارتفاع لوحة تتمدّد). */
export function StickySectionCardShell({
  state,
  className,
  children,
}: {
  state: StickyCardState;
  className?: string;
  children: ReactNode;
}) {
  const { contentRef, wrapperRef, enabled, wrapperStyle, stickyStyle, scale, y, veilOpacity } =
    state;
  return (
    <div
      ref={wrapperRef}
      style={wrapperStyle}
      className="relative isolate z-0"
      data-motion-sticky={enabled ? "enabled" : "disabled"}
    >
      <div className={cn(enabled && "sticky")} style={stickyStyle}>
        <motion.div
          ref={contentRef}
          style={{ transformOrigin: "center top", ...(enabled ? { scale, y } : {}) }}
          className={cn(
            // سطح البطاقة يبقى على كل المقاسات (تسلسل بصري للبطاقات على
            // الجوال أيضًا)؛ الخلفية معتمة إجباريًا حتى تغطّي ما قبلها.
            "relative mx-3 overflow-hidden rounded-[1.75rem] border border-hairline bg-background shadow-lift sm:mx-4 lg:mx-6",
            className,
          )}
        >
          {children}
          {enabled && (
            <motion.span
              aria-hidden
              style={{ opacity: veilOpacity }}
              className="pointer-events-none absolute inset-0 z-10 bg-navy"
            />
          )}
        </motion.div>
      </div>
    </div>
  );
}

/** غلاف بسيط لقسم لا يحتاج الوصول إلى enabled من داخله. */
export function StickySectionCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const state = useStickySectionCard();
  return (
    <StickySectionCardShell state={state} className={className ?? ""}>
      {children}
    </StickySectionCardShell>
  );
}
