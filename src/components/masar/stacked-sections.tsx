import {
  Children,
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";

/**
 * أقسام الرئيسية كبطاقات متراكمة (stacked sticky cards).
 *
 * الفكرة: كل قسم بطاقة كاملة — عنوانها ومحتواها معًا داخل نفس العنصر
 * اللاصق، فلا يمكن أن ينفصل العنوان عن جسم القسم (وهي المشكلة التي ظهرت في
 * التنفيذ السابق حيث كان المحتوى الداخلي وحده لاصقًا). البطاقات أشقّاء
 * مباشرون، كلٌّ منها `position: sticky` عند نفس الإزاحة أسفل الهيدر مع
 * z-index تصاعدي، فترتفع كل بطاقة فوق سابقتها طبيعيًا أثناء التمرير بلا
 * مسارات تمرير صناعية: مسافة التمرير = مجموع ارتفاعات البطاقات نفسها.
 *
 * التفعيل مشروط: سطح مكتب (>=1024px) + عدم تفضيل تقليل الحركة + أن يتّسع
 * *كل* محتوى بطاقة داخل المساحة المتاحة تحت الهيدر. الشرط الأخير جوهري:
 * البطاقة اللاصقة الأطول من الشاشة يُقتطع أسفلها ولا يمكن الوصول إليه، لذا
 * نقيس فعليًا (ResizeObserver) وننزل إلى التدفّق الطبيعي بدل قصّ المحتوى.
 */

/** إزاحة الهيدر الآمنة (الهيدر ~72px بأقصى حالاته) + هامش سفلي للبطاقة. */
export const STICKY_TOP_PX = 96;
export const BOTTOM_GAP_PX = 28;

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

type StackContextValue = {
  enabled: boolean;
  count: number;
  progress: MotionValue<number>;
  /** نسبة تقدّم المجموعة التي تلتصق عندها كل بطاقة — تُقاس فعليًا لا تُقدَّر. */
  stickPoints: number[];
};

/** مقارنة سطحية تمنع إعادة التصيير عند إعادة قياس تعطي النتيجة نفسها. */
function sameNumbers(a: number[], b: number[]) {
  return a.length === b.length && a.every((v, i) => Math.abs(v - (b[i] ?? 0)) < 0.0005);
}

const StackContext = createContext<StackContextValue | null>(null);

/**
 * هل البطاقة الحاوية حاليًا في وضع التكديس اللاصق فعليًا؟ يستخدمها محتوى
 * داخل بطاقة يحتاج تكييف سلوكه (مثل تحديد ارتفاع لوحة تتمدّد) بدل تعطيل
 * المجموعة كلها عند نموّه — راجع IntegratedApproach.
 */
export function useIsStackedActive() {
  return useContext(StackContext)?.enabled ?? false;
}

export function StackedSectionGroup({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const groupRef = useRef<HTMLDivElement>(null);
  const count = Children.count(children);
  const isDesktop = useIsDesktop(1024);
  const prefersReducedMotion = useReducedMotion();
  const [fits, setFits] = useState(false);
  const [stickPoints, setStickPoints] = useState<number[]>([]);

  // تقدّم التمرير عبر المجموعة كاملة: 0 عند وصول أعلاها لأعلى الشاشة و1 عند
  // خروج أسفلها. قيمة حركة خام — لا تُسبّب أي إعادة تصيير في React.
  const { scrollYProgress } = useScroll({
    target: groupRef,
    offset: ["start start", "end end"],
  });

  const candidate = isDesktop && !prefersReducedMotion;

  useEffect(() => {
    if (!candidate) {
      setFits(false);
      return;
    }
    const el = groupRef.current;
    if (!el) return;

    let frame = 0;
    const measure = () => {
      const available = window.innerHeight - STICKY_TOP_PX - BOTTOM_GAP_PX;
      const cards = Array.from(el.children) as HTMLElement[];
      setFits(
        cards.length > 1 &&
          cards.every((card) => {
            const surface = (card.firstElementChild as HTMLElement | null) ?? card;
            return surface.scrollHeight <= available;
          }),
      );

      // نقطة التصاق كل بطاقة على مقياس تقدّم المجموعة. تُشتق من الموضع
      // التخطيطي الفعلي (offsetTop داخل المجموعة `relative`) لا من قسمة
      // متساوية: القسمة المتساوية تجعل البطاقة القادمة تبدأ التراجع قبل أن
      // تصل مكانها فتبدو شفافة وتظهر البطاقة التي تحتها من خلالها.
      const span = el.offsetHeight - window.innerHeight;
      if (span > 0) {
        const points = cards.map((card) =>
          Math.min(1, Math.max(0, (card.offsetTop - STICKY_TOP_PX) / span)),
        );
        setStickPoints((prev) => (sameNumbers(prev, points) ? prev : points));
      }
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    schedule();
    // يراقب نمو المحتوى أيضًا (مثل فتح لوحة تفاصيل داخل قسم): إن تجاوز
    // المحتوى الشاشة ننزل للتدفّق الطبيعي بدل قصّ ما فتحه المستخدم للتو.
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, [candidate]);

  const enabled = candidate && fits;

  return (
    <StackContext.Provider value={{ enabled, count, progress: scrollYProgress, stickPoints }}>
      {/* isolate: يحصر z-index البطاقات داخل المجموعة فلا تنافس الهيدر الثابت. */}
      <div
        ref={groupRef}
        className={cn("relative isolate", !enabled && "space-y-6 lg:space-y-8", className)}
      >
        {children}
      </div>
    </StackContext.Provider>
  );
}

export function StackedSection({
  index,
  children,
  className,
}: {
  index: number;
  children: ReactNode;
  className?: string;
}) {
  const ctx = useContext(StackContext);
  // قيمة احتياطية ثابتة حتى تبقى ترتيبية الخطّافات واحدة خارج المجموعة.
  const fallbackProgress = useMotionValue(0);
  const progress = ctx?.progress ?? fallbackProgress;
  const count = ctx?.count ?? 1;
  const enabled = ctx?.enabled ?? false;

  // البطاقة تتراجع بالضبط بين لحظة التصاقها ولحظة التصاق التالية فوقها —
  // أي طوال صعود البطاقة التالية عليها، لا قبل ذلك.
  const points = ctx?.stickPoints ?? [];
  const measuredStart = points[index];
  const measuredEnd = points[index + 1];
  const start = measuredStart ?? index / count;
  const rawEnd = measuredEnd ?? (index + 1) / count;
  // useTransform يتطلّب مدى تصاعديًا صارمًا.
  const end = rawEnd > start ? rawEnd : start + 0.001;

  const scale = useTransform(progress, [start, end], [1, 0.975]);
  const y = useTransform(progress, [start, end], [0, -14]);
  // الخفوت يتم بحجاب معتم فوق البطاقة لا بخفض شفافيتها: خفض الشفافية كان
  // يجعل البطاقة المتراجعة زجاجية فتظهر البطاقة التي تحتها من خلالها.
  const veilOpacity = useTransform(progress, [start, end], [0, 0.14]);

  // البطاقة الأخيرة لا يعلوها شيء، فلا تتراجع.
  const recede = enabled && index < count - 1;

  return (
    <div
      className={cn(enabled && "sticky")}
      style={enabled ? { top: STICKY_TOP_PX, zIndex: index + 1 } : {}}
    >
      <motion.div
        style={{
          transformOrigin: "center top",
          ...(recede ? { scale, y } : {}),
        }}
        className={cn(
          // سطح البطاقة نفسه يبقى على كل المقاسات (تسلسل بصري للبطاقات على
          // الجوال أيضًا)؛ الخلفية معتمة إجباريًا حتى تغطّي البطاقة سابقتها.
          // الارتفاع طبيعي لا مفروض: البطاقة بطول قسمها تمامًا فلا تظهر
          // أشرطة فارغة حوله، ونقاط الالتصاق تُقاس فعليًا فلا تشترط تساوي
          // الارتفاعات.
          "relative mx-3 overflow-hidden rounded-[1.75rem] border border-hairline bg-background shadow-lift sm:mx-4 lg:mx-6",
          className,
        )}
      >
        {children}
        {recede && (
          <motion.span
            aria-hidden
            style={{ opacity: veilOpacity }}
            className="pointer-events-none absolute inset-0 z-10 bg-navy"
          />
        )}
      </motion.div>
    </div>
  );
}
