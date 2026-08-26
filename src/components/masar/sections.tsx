import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
  type Variants,
} from "motion/react";
import { Link } from "@tanstack/react-router";
import { useHorizontalCarousel } from "@/hooks/use-horizontal-carousel";
import { solutions, growthStages, whyUs, processSteps, projectStages, systems } from "@/data/site";
import type { Service } from "@/data/services";
import { SectionHeader, CarouselArrows, Reveal } from "./section";
import { SmartLeadForm } from "./smart-lead-form";
import { ServiceDetailWithForm } from "./service-detail-with-form";
import { useLanguage } from "@/lib/i18n";
import {
  BOTTOM_GAP_PX,
  StickySectionCardShell,
  STICKY_TOP_PX,
  useIsCompactDesktop,
  useScrollStoryEnabled,
  useStickySectionCard,
} from "./stacked-sections";
import {
  GridBackground,
  GeometricShapes,
  ApproachConnectors,
  WhyUsIcon,
  whyUsIconOrder,
  type WhyUsIconName,
} from "@/components/ui/vectors";
import { cn } from "@/lib/utils";
import { motionDistance, motionDuration, motionEase, motionStagger } from "@/lib/motion-tokens";
import { brandColors } from "@/lib/brand-colors";

// أسماء أيقونات مكتبة WhyUsIcons المتّجهة. أي خدمة يحمل حقل icon فيها أحد
// هذه الأسماء يُرسَم من المكتبة الأحدث؛ وإلا يعود للأيقونات القديمة أدناه
// (فتبقى الخدمات الأصلية بأيقوناتها كما هي).
const WHY_US_ICON_NAMES = [
  "strategy",
  "layers",
  "team",
  "rocket",
  "screen",
  "gear",
  "grid",
  "star",
  "network",
] as const satisfies readonly WhyUsIconName[];

function ServiceGlyph({ name }: { name: string }) {
  if ((WHY_US_ICON_NAMES as readonly string[]).includes(name)) {
    return <WhyUsIcon name={name as WhyUsIconName} />;
  }
  return <Icon name={name} />;
}

const icons: Record<string, string> = {
  rocket: "M5 19l3-1 8-8a3 3 0 10-4-4l-8 8-1 3 2 2z",
  monitor: "M3 5h18v11H3zM8 20h8",
  trending: "M3 17l6-6 4 4 8-8M21 7v5h-5",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM4 12h2m12 0h2M12 4v2m0 12v2",
  layers: "M12 3l9 5-9 5-9-5 9-5zM3 14l9 5 9-5",
  users:
    "M16 19v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 7a3 3 0 100 6 3 3 0 000-6zM21 19v-1a4 4 0 00-3-3.9",
};

export function Icon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d={icons[name] ?? icons["layers"]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SolutionCard({ s, index = 0 }: { s: (typeof solutions)[number]; index?: number }) {
  return (
    <Reveal delay={(index % 3) * 0.05} className="h-full">
      <motion.div whileHover={{ y: -6 }} className="h-full">
        <Link
          to="/solutions/$slug"
          params={{ slug: s.id }}
          className="group flex h-full flex-col rounded-3xl border border-hairline bg-background p-6 shadow-soft transition-shadow hover:shadow-lift"
        >
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sky text-primary">
            <ServiceGlyph name={s.icon} />
          </span>
          <h3 className="mt-4 text-lg font-bold text-navy">{s.title}</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
            تفاصيل الحل
            <span className="transition-transform group-hover:-translate-x-1" aria-hidden>
              ←
            </span>
          </span>
        </Link>
      </motion.div>
    </Reveal>
  );
}

export function Solutions() {
  return (
    <section id="solutions" className="py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="الحلول"
          title="حلول متكاملة تدعم كل جانب من مشروعك"
          subtitle="اختر الحل المناسب لمرحلتك واطّلع على تفاصيله."
          align="start"
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {solutions.map((s, i) => (
            <SolutionCard key={s.id} s={s} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function GrowthJourney() {
  const [active, setActive] = useState(0);
  const c = useHorizontalCarousel();
  return (
    <section id="journey" className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="مراحل النمو"
          title="رحلة نمو مشروعك"
          subtitle="نرافقك في كل مرحلة من فكرة المشروع إلى التوسع والنمو"
        />
        <div className="mt-10 flex items-center justify-center">
          <CarouselArrows onPrev={c.prev} onNext={c.next} atStart={c.atStart} atEnd={c.atEnd} />
        </div>
      </div>

      <div
        ref={c.ref}
        tabIndex={0}
        role="region"
        aria-label="مراحل النمو"
        onKeyDown={c.onKeyDown}
        {...c.hoverProps}
        className="no-scrollbar mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 outline-none sm:px-6 lg:justify-center"
      >
        {growthStages.map((s, i) => {
          const isActive = active === i;
          return (
            <motion.button
              key={s.no}
              data-slide
              type="button"
              onClick={() => setActive(i)}
              animate={{ scale: isActive ? 1 : 0.95, opacity: isActive ? 1 : 0.65 }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.3 }}
              className={cn(
                "w-[74vw] shrink-0 snap-center rounded-3xl border bg-background p-6 text-start sm:w-[19rem]",
                isActive ? "border-primary shadow-lift" : "border-hairline shadow-soft",
              )}
            >
              <span className="text-2xl font-black text-primary/25">{s.no}</span>
              <h3 className="mt-2 text-xl font-bold text-navy">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.short}</p>
              <AnimatePresence initial={false}>
                {isActive && (
                  <motion.ul
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    {s.details.map((d) => (
                      <li key={d} className="mt-2 flex items-center gap-2 text-sm text-navy/80">
                        <span className="h-1.5 w-1.5 rounded-full bg-growth" aria-hidden />
                        {d}
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-6 flex justify-center gap-2">
        {growthStages.map((s, i) => (
          <button
            key={s.no}
            type="button"
            aria-label={`المرحلة ${s.title}`}
            onClick={() => setActive(i)}
            className={cn(
              "h-2 rounded-full transition-all",
              active === i ? "w-6 bg-primary" : "w-2 bg-hairline",
            )}
          />
        ))}
      </div>
    </section>
  );
}

/**
 * "لماذا نحن" — ظهور متدرّج ناعم للبنود: تبدأ خافتة قليلًا ومنخفضة ثم تستقر
 * في مكانها. نمط مستقل عن "نهجنا" حتى لا تتكرّر الحركة نفسها بين بطاقتين
 * متتاليتين في المكدّس.
 */
const whyUsContainerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const whyUsItemVariants: Variants = {
  hidden: { y: 20, opacity: 0.65, scale: 0.98 },
  visible: {
    y: 0,
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

/**
 * "نهجنا" — كشف تتابعي للمراحل على طول الخط الزمني: كل مرحلة تظهر بعد
 * سابقتها بفارق أوضح (0.16) بحيث يُقرأ التسلسل 01 → 02 → 03 كتقدّم على
 * المسار الذي يرسمه ApproachConnectors، لا كشبكة تظهر دفعة واحدة.
 */
const approachContainerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.13, delayChildren: 0.2 } },
};

const approachItemVariants: Variants = {
  hidden: { y: motionDistance.reveal, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: motionDuration.reveal, ease: motionEase },
  },
};

type ApproachStep = {
  no: string;
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  description: string;
  descriptionEn: string;
  benefits: string[];
  benefitsEn: string[];
  keywords: string[];
  keywordsEn: string[];
};

/**
 * مرحلة واحدة من قصة «نهجنا». لا نستخدم setState أثناء التمرير؛ كل مرحلة
 * تقرأ MotionValue المشترك وتحوّله إلى تركيز بصري محلي. النقر يبقى مستقلًا
 * لفتح التفاصيل، لذلك لا يفرض التمرير نموذجًا أو ينقل التركيز تلقائيًا.
 */
function ApproachStoryStep({
  step,
  index,
  total,
  progress,
  storyEnabled,
  active,
  onToggle,
}: {
  step: { no: string; title: string; desc: string };
  index: number;
  total: number;
  progress: MotionValue<number>;
  storyEnabled: boolean;
  active: boolean;
  onToggle: () => void;
}) {
  const center = (index + 0.5) / total;
  const storyOpacity = useTransform(progress, (value) =>
    Math.max(0.5, 1 - Math.abs(value - center) * total * 0.9),
  );
  const storyScale = useTransform(progress, (value) =>
    Math.max(0.975, 1 - Math.abs(value - center) * 0.035),
  );
  const storyY = useTransform(progress, (value) =>
    Math.min(8, Math.abs(value - center) * total * 4),
  );
  const dotBackground = useTransform(
    progress,
    [Math.max(0, center - 0.1), center, Math.min(1, center + 0.1)],
    [brandColors.navy, brandColors.slate, brandColors.navy],
  );
  const dotBorder = useTransform(
    progress,
    [Math.max(0, center - 0.1), center, Math.min(1, center + 0.1)],
    ["rgba(255,255,255,0.25)", brandColors.slate, "rgba(255,255,255,0.25)"],
  );

  return (
    <motion.button
      variants={approachItemVariants}
      {...(storyEnabled && !active
        ? { style: { opacity: storyOpacity, scale: storyScale, y: storyY } }
        : {})}
      whileHover={{ y: -4 }}
      type="button"
      onClick={onToggle}
      aria-expanded={active}
      className="group relative flex w-full items-start gap-4 text-start lg:flex-col lg:items-start lg:gap-0"
    >
      <motion.span
        style={
          storyEnabled && !active ? { backgroundColor: dotBackground, borderColor: dotBorder } : {}
        }
        className={cn(
          "font-display relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 text-sm font-bold tabular-nums transition-colors",
          active
            ? "border-secondary bg-secondary text-primary-foreground"
            : "border-primary-foreground/25 bg-navy text-primary-foreground/70 group-hover:border-secondary group-hover:text-secondary",
        )}
        aria-hidden
      >
        {step.no}
      </motion.span>
      <span className="min-w-0 flex-1 lg:mt-5">
        <span className="block text-lg font-bold">{step.title}</span>
        <span className="mt-2 block text-sm leading-relaxed text-primary-foreground/70">
          {step.desc}
        </span>
        <span
          className={cn(
            "mt-3 block h-px bg-secondary transition-all",
            active ? "w-12 opacity-100" : "w-0 opacity-0",
          )}
          aria-hidden
        />
      </span>
    </motion.button>
  );
}

/**
 * لماذا AMA — تركيبة تحريرية غير متماثلة (نص + خط زمني مرقّم) بدل شبكة
 * بطاقات: تشرح كيف تربط AMA احتياجات المشروع المختلفة ضمن منظومة واحدة،
 * بدل عرضها كخدمات منفصلة. تُستخدم في الرئيسية وصفحة "لماذا AMA" معًا.
 *
 * كل بند يفتح لوحة ثنائية الأعمدة (ServiceDetailWithForm): نموذج تواصل
 * مصغّر مرتبط بسياق هذا البند تحديدًا + محتوى تفصيلي غني بالكلمات
 * المفتاحية عنه، بدل نموذج عام منفصل عن السياق.
 */
export function WhyUsGrid({
  items = whyUs,
  compact = false,
}: {
  items?: typeof whyUs;
  compact?: boolean;
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  // معرّف مستقر بالفهرس لا بالعنوان: العنوان يتغيّر مع اللغة، فلو اعتمدنا
  // عليه لانكسرت مطابقة "البند المفتوح" عند تبديل اللغة أثناء تفاعل الزائر.
  const [openItem, setOpenItem] = useState<number | null>(null);
  const [focusIndex, setFocusIndex] = useState(0);
  const state = useStickySectionCard();
  const enabled = compact && state.enabled;
  // ارتفاعات مضغوطة إضافيًا (حشو أقل) عند سطح مكتب قصير (لابتوبات 768/720px
  // ارتفاعًا) — بلا حذف بنود أو تصغير خط، فقط حشو أقل حول المحتوى نفسه.
  const shortDesktop = useIsCompactDesktop();
  const sectionRef = useRef<HTMLElement>(null);
  const spotlightEnabled = useScrollStoryEnabled(1024);
  const { scrollYProgress: whyUsProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });
  const spotlightY = useTransform(whyUsProgress, [0, 1], ["-30%", "115%"]);
  const spotlightOpacity = useTransform(whyUsProgress, [0, 0.2, 0.8, 1], [0, 0.65, 0.65, 0]);
  const baselineHeightRef = useRef(0);
  const [detailMaxHeight, setDetailMaxHeight] = useState<number | undefined>(undefined);

  useMotionValueEvent(whyUsProgress, "change", (value) => {
    if (!spotlightEnabled || items.length === 0) return;
    const local = Math.min(0.999, Math.max(0, (value - 0.2) / 0.6));
    const next = Math.floor(local * items.length);
    setFocusIndex((current) => (current === next ? current : next));
  });

  useLayoutEffect(() => {
    if (!openItem && sectionRef.current)
      baselineHeightRef.current = sectionRef.current.scrollHeight;
  }, [openItem]);

  useLayoutEffect(() => {
    if (!enabled || !openItem) {
      setDetailMaxHeight(undefined);
      return;
    }
    const compute = () => {
      const available = window.innerHeight - STICKY_TOP_PX - BOTTOM_GAP_PX;
      const SAFETY_BUFFER = 20;
      const budget = available - baselineHeightRef.current - SAFETY_BUFFER;
      setDetailMaxHeight(Math.max(160, budget));
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, [enabled, openItem]);

  const section = (
    <section
      ref={sectionRef}
      id="why-us"
      aria-labelledby="why-us-title"
      className={cn(
        "relative isolate overflow-hidden",
        compact && shortDesktop ? "py-6 lg:py-7" : compact ? "py-10 lg:py-12" : "py-20 lg:py-28",
      )}
    >
      {/* شبكة نقاط خفيفة خلف المحتوى النصّي */}
      <GridBackground variant="dots" className="opacity-60" />
      {spotlightEnabled && (
        <motion.div
          aria-hidden
          style={{ y: spotlightY, opacity: spotlightOpacity }}
          className="pointer-events-none absolute inset-x-[8%] top-0 h-72 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(0,102,255,0.09),transparent_68%)] blur-2xl"
        />
      )}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <div
          className={cn(
            "grid lg:grid-cols-[0.85fr_1.15fr]",
            compact ? "gap-8 lg:gap-12" : "gap-12 lg:gap-16",
          )}
        >
          <Reveal>
            {/* داخل بطاقة المكدّس القسم كلّه لاصق أصلًا، فالتثبيت الداخلي هنا
                يصبح تثبيتًا داخل تثبيت — يُلغى في الوضع المضغوط. */}
            <div className={cn(!compact && "lg:sticky lg:top-28")}>
              <span className="mb-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
                <span className="h-px w-6 bg-primary" aria-hidden />
                {isEn ? "Why AMA BUSINESS SOLUTIONS" : "لماذا AMA BUSINESS SOLUTIONS"}
              </span>
              <h2
                id="why-us-title"
                className="font-display max-w-[20ch] text-[clamp(1.65rem,3.2vw,2.35rem)] font-semibold leading-[1.28] tracking-[-0.025em] text-balance text-navy"
              >
                {isEn
                  ? "Connected solutions designed around your project's needs"
                  : "حلول مترابطة صُممت حول احتياجات مشروعك"}
              </h2>
              <p className="mt-5 max-w-[42rem] text-[0.95rem] leading-[1.9] text-pretty text-muted-foreground sm:text-base">
                {isEn
                  ? "AMA BUSINESS SOLUTIONS brings together management strategy, business organization, digital solutions, brand identity, marketing, and operational support within one connected business-consulting system — for entrepreneurs, startups, and small businesses in Saudi Arabia, instead of dealing with scattered providers for every separate need."
                  : "تجمع AMA BUSINESS SOLUTIONS بين الاستراتيجية الإدارية وتنظيم الأعمال والحلول الرقمية والهوية البصرية والتسويق والدعم التشغيلي ضمن منظومة استشارات أعمال واحدة مترابطة، لرواد الأعمال والشركات الناشئة والمنشآت الصغيرة في السعودية — بدل التعامل مع جهات متفرقة لكل احتياج على حدة."}
              </p>
              <Link
                to="/solutions"
                className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-primary"
              >
                {isEn ? "Explore all solutions" : "استكشف كل الحلول"}
                <span aria-hidden>←</span>
              </Link>
            </div>
          </Reveal>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={whyUsContainerVariants}
          >
            {items.map((f, i) => {
              const active = openItem === i;
              const focused = spotlightEnabled && focusIndex === i;
              const emphasized = active || focused;
              return (
                <motion.div
                  key={f.title}
                  variants={whyUsItemVariants}
                  {...(spotlightEnabled
                    ? { animate: { y: focused ? -4 : 0, opacity: emphasized ? 1 : 0.72 } }
                    : {})}
                  whileHover={{ y: -3 }}
                  transition={{ duration: motionDuration.micro, ease: motionEase }}
                  className={cn(
                    "rounded-2xl px-4 transition-all duration-300",
                    // زجاجية شفافة عند التفعيل/المرور، مع فاصل رفيع بين
                    // العناصر في الحالة العادية.
                    active
                      ? "border border-primary/20 bg-background/70 shadow-soft backdrop-blur-sm"
                      : focused
                        ? "border border-primary/10 bg-background/55 shadow-soft backdrop-blur-sm"
                        : "border border-transparent border-t-hairline first:border-t-transparent hover:bg-background/50 hover:backdrop-blur-sm",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setOpenItem(active ? null : i)}
                    aria-expanded={active}
                    className={cn(
                      "group flex w-full items-start gap-4 text-start sm:gap-5",
                      compact && shortDesktop ? "py-3" : "py-6",
                    )}
                  >
                    <span
                      className={cn(
                        "relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl transition-[background-color]",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-sky text-primary group-hover:bg-primary group-hover:text-primary-foreground",
                      )}
                      aria-hidden
                    >
                      <WhyUsIcon name={whyUsIconOrder[i % whyUsIconOrder.length] ?? "layers"} />
                      {/* رقم التسلسل كشارة صغيرة أعلى الأيقونة */}
                      <span className="font-display absolute -top-1.5 -left-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-navy px-1 text-[9px] font-bold tabular-nums text-primary-foreground">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1 pt-1">
                      <span className="block text-lg font-bold text-navy sm:text-xl">
                        {isEn ? f.titleEn : f.title}
                      </span>
                      <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">
                        {isEn ? f.metricEn : f.metric}
                      </span>
                    </span>
                  </button>
                  <div
                    style={
                      active && detailMaxHeight
                        ? { maxHeight: detailMaxHeight, overflowY: "auto" }
                        : {}
                    }
                  >
                    <ServiceDetailWithForm
                      open={active}
                      item={{
                        title: isEn ? f.titleEn : f.title,
                        metric: isEn ? f.metricEn : f.metric,
                        description: isEn ? f.descriptionEn : f.description,
                        benefits: isEn ? f.benefitsEn : f.benefits,
                        keywords: isEn ? f.keywordsEn : f.keywords,
                      }}
                      situation={`why-${i + 1}`}
                      source="why-us"
                      step="why-us"
                    />
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </div>
    </section>
  );

  if (!compact) return section;
  return <StickySectionCardShell state={state}>{section}</StickySectionCardShell>;
}

/** تدرّج ظهور بطاقات الخدمات — نمط خاص بهذه البطاقة لا يتكرّر في غيرها. */
const servicesContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: motionStagger.default, delayChildren: motionStagger.fast },
  },
};

const servicesItemVariants: Variants = {
  hidden: { y: motionDistance.reveal, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: motionDuration.reveal, ease: motionEase },
  },
};

/**
 * خدماتنا الرئيسية — البطاقة الأولى في مكدّس الرئيسية.
 *
 * ترويسة القسم ومحتواه يعيشان داخل نفس العنصر اللاصق (البطاقة) في
 * StackedSection، فلا ينفصل العنوان عن الخدمات أبدًا أثناء التمرير. الخدمات
 * الثلاث الرئيسية تُعرض دفعةً واحدة في صفّ واحد ليرى الزائر أنها تنتمي
 * لقسم واحد، بلا تمرير داخلي إضافي.
 *
 * تُقرأ من قاعدة البيانات (الخدمات النشطة والمخصصة للرئيسية) عبر
 * src/lib/services.functions.ts — بطاقات أيقونية لا صُورية: الخدمات الثلاث
 * الحالية لا تحمل صورًا خاصة بها، فاستخدام الصور كان سيكرّر صورة واحدة.
 */
export function HomeServices({
  services,
  compact = false,
}: {
  services: Service[];
  compact?: boolean;
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const state = useStickySectionCard();
  const items = services.slice(0, 3);
  if (items.length === 0) return null;

  const section = (
    <section id="solutions" className={compact ? "py-10 lg:py-12" : "py-20 lg:py-28"}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow={isEn ? "Our main services" : "خدماتنا الرئيسية"}
          title={
            isEn
              ? "Connecting consulting with execution through integrated solutions"
              : "نربط الاستشارة بالتنفيذ ضمن حلول متكاملة"
          }
          subtitle={
            isEn
              ? "We help you organize the idea, build a digital presence, and run the business through connected services built around your project's stage."
              : "نساعدك على تنظيم الفكرة وبناء الحضور الرقمي وتشغيل الأعمال، عبر خدمات مترابطة تُبنى حول مرحلة مشروعك."
          }
          align="start"
          action={
            <Link
              to="/solutions"
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
            >
              {isEn ? "All services" : "كل الخدمات"}
              <span aria-hidden>←</span>
            </Link>
          }
        />

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
          variants={servicesContainerVariants}
          className="mt-8 grid gap-5 md:grid-cols-3"
        >
          {items.map((s) => (
            <motion.div key={s.id} variants={servicesItemVariants} className="h-full">
              <Link
                to="/solutions/$slug"
                params={{ slug: s.id }}
                className="group flex h-full flex-col rounded-2xl border border-hairline bg-background p-6 shadow-soft transition-all duration-300 hover:border-primary hover:shadow-lift"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sky text-primary transition-transform duration-300 group-hover:scale-105">
                  <ServiceGlyph name={s.icon} />
                </span>
                <h3 className="font-display mt-5 text-lg font-semibold leading-[1.2] text-navy">
                  {s.title}
                </h3>
                <p className="mt-3 line-clamp-4 flex-1 text-sm leading-[1.85] text-pretty text-muted-foreground">
                  {s.desc}
                </p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  {isEn ? "Discover the service" : "اكتشف الخدمة"}
                  <span className="transition-transform group-hover:-translate-x-1" aria-hidden>
                    ←
                  </span>
                </span>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );

  if (!compact) return section;
  return <StickySectionCardShell state={state}>{section}</StickySectionCardShell>;
}

/**
 * منظومة الحلول — سردية موجزة توضح ربط الاستشارة بالتنفيذ عبر مراحل
 * متتابعة، بتصميم تحريري (خط زمني نصي) بدل مخطط تدفق SaaS.
 */
const approachSteps: ApproachStep[] = [
  {
    no: "01",
    title: "الاستراتيجية",
    titleEn: "Strategy",
    desc: "نفهم الاحتياج ونرتّب الأولويات قبل التنفيذ.",
    descEn: "We understand the need and set priorities before execution.",
    description:
      "نبدأ كل مشروع بجلسة استشارات إدارية نفهم فيها وضعك الحالي وأهدافك، ثم نرتّب أولويات العمل بناءً على الأثر الفعلي لا على الحماس اللحظي — فلا يُصرف أي جهد أو ميزانية قبل وضوح الوجهة.",
    descriptionEn:
      "We start every project with a management-consulting session to understand your current situation and goals, then set work priorities based on real impact, not momentary enthusiasm — so no effort or budget is spent before the direction is clear.",
    benefits: [
      "تشخيص دقيق لمرحلة مشروعك واحتياجاته قبل أي إنفاق",
      "خارطة أولويات مبنية على الأثر لا على ردود الفعل",
      "أساس استراتيجي يوجّه كل المراحل التالية",
    ],
    benefitsEn: [
      "An accurate diagnosis of your project's stage and needs before any spending",
      "A priority map built on impact, not reactions",
      "A strategic foundation that guides every stage that follows",
    ],
    keywords: ["استشارات إدارية", "ترتيب الأولويات", "استراتيجية الأعمال"],
    keywordsEn: ["management consulting", "setting priorities", "business strategy"],
  },
  {
    no: "02",
    title: "الأعمال",
    titleEn: "Business",
    desc: "نبني الأساس التنظيمي والإداري لمشروعك.",
    descEn: "We build the organizational and administrative foundation of your project.",
    description:
      "نضع الهيكل التنظيمي والإجرائي الذي يجعل مشروعك قابلًا للتشغيل والنمو: تنظيم الأدوار، وتوثيق العمليات، وبناء أساس إداري يمنع الفوضى مع اتساع حجم العمل.",
    descriptionEn:
      "We put in place the organizational and procedural structure that makes your project ready to run and grow: organizing roles, documenting processes, and building an administrative foundation that prevents chaos as the business scales.",
    benefits: [
      "هيكل تنظيمي وإجراءات عمل واضحة قابلة للتوسّع",
      "توثيق العمليات الأساسية لتقليل الاعتماد على الأشخاص",
      "أساس إداري يستوعب نمو حجم الأعمال دون ارتباك",
    ],
    benefitsEn: [
      "A scalable organizational structure and clear work procedures",
      "Core processes documented to reduce dependency on specific people",
      "An administrative foundation that absorbs business growth without confusion",
    ],
    keywords: ["تنظيم أعمال", "هيكلة العمليات", "الإدارة التشغيلية"],
    keywordsEn: ["business organization", "process structuring", "operations management"],
  },
  {
    no: "03",
    title: "الرقمي",
    titleEn: "Digital",
    desc: "نصمم ونطوّر الحضور الرقمي بأداء وتجربة واضحة.",
    descEn: "We design and build a digital presence with clear performance and experience.",
    description:
      "نبني حضورك الرقمي — موقعًا أو متجرًا أو نظامًا — بتجربة استخدام واضحة وأداء عالٍ، مربوطًا بخطة التسويق والتشغيل بدل صفحة معزولة لا تُحوّل الزيارات إلى نتائج.",
    descriptionEn:
      "We build your digital presence — a website, store, or system — with a clear user experience and high performance, connected to your marketing and operations plan instead of an isolated page that never turns visits into results.",
    benefits: [
      "موقع أو متجر بتجربة استخدام واضحة وأداء سريع",
      "ربط الحضور الرقمي بخطة التسويق والتشغيل فعليًا",
      "أساس تقني قابل للتوسع مع نمو الطلبات",
    ],
    benefitsEn: [
      "A website or store with a clear user experience and fast performance",
      "A digital presence genuinely connected to your marketing and operations plan",
      "A technical foundation that scales as orders grow",
    ],
    keywords: ["حلول رقمية", "تطوير المواقع والمتاجر", "تجربة المستخدم"],
    keywordsEn: ["digital solutions", "website and store development", "user experience"],
  },
  {
    no: "04",
    title: "الهوية",
    titleEn: "Identity",
    desc: "نمنح مشروعك حضورًا بصريًا يعكس مكانته.",
    descEn: "We give your project a visual presence that reflects its standing.",
    description:
      "نصمم هوية بصرية متكاملة تعكس مكانة مشروعك وتميّزه عن منافسيه، من الشعار إلى نظام الألوان والخطوط والتطبيقات، بما يبني ثقة العميل من أول انطباع.",
    descriptionEn:
      "We design a complete brand identity that reflects your project's standing and sets it apart from competitors — from the logo to the color system, typography, and applications — building customer trust from the first impression.",
    benefits: [
      "هوية بصرية متسقة عبر كل نقاط التواصل مع العميل",
      "تمييز واضح عن المنافسين يبني الثقة والتذكّر",
      "نظام تصميم قابل للتطبيق على كل موادك المستقبلية",
    ],
    benefitsEn: [
      "A consistent brand identity across every customer touchpoint",
      "Clear differentiation from competitors that builds trust and recall",
      "A design system that applies to all your future materials",
    ],
    keywords: ["الهوية البصرية", "تصميم الشعار", "العلامة التجارية"],
    keywordsEn: ["brand identity", "logo design", "branding"],
  },
  {
    no: "05",
    title: "التشغيل",
    titleEn: "Operations",
    desc: "نرافقك في التشغيل والمتابعة بعد الإطلاق.",
    descEn: "We stay with you for operations and follow-up after launch.",
    description:
      "لا ينتهي دورنا عند الإطلاق: نرافقك في التشغيل اليومي والمتابعة، ونقيس الأداء بتقارير دورية تحوّل الأرقام إلى قرارات تحسين فعلية بدل تركك وحدك بعد التسليم.",
    descriptionEn:
      "Our role doesn't end at launch: we stay with you for day-to-day operations and follow-up, and measure performance with regular reports that turn numbers into real improvement decisions, instead of leaving you on your own after delivery.",
    benefits: [
      "مرافقة تشغيلية ومتابعة مستمرة بعد الإطلاق",
      "تقارير دورية تقيس الأداء الفعلي لا التقديرات",
      "دورة تحسين مستمرة مبنية على بيانات حقيقية",
    ],
    benefitsEn: [
      "Operational support and ongoing follow-up after launch",
      "Regular reports that measure real performance, not estimates",
      "A continuous improvement cycle built on real data",
    ],
    keywords: ["دعم التشغيل", "متابعة الأداء", "تقارير دورية"],
    keywordsEn: ["operational support", "performance tracking", "regular reports"],
  },
];

export function IntegratedApproach({ compact = false }: { compact?: boolean }) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const displaySteps = approachSteps.map((s) => ({
    no: s.no,
    title: isEn ? s.titleEn : s.title,
    desc: isEn ? s.descEn : s.desc,
    description: isEn ? s.descriptionEn : s.description,
    benefits: isEn ? s.benefitsEn : s.benefits,
    keywords: isEn ? s.keywordsEn : s.keywords,
  }));
  const [open, setOpen] = useState<string | null>(null);
  const selected = displaySteps.find((s) => s.no === open);
  const state = useStickySectionCard();
  const sectionRef = useRef<HTMLElement>(null);
  const storyEnabled = useScrollStoryEnabled(1024);
  const { scrollYProgress: approachProgress } = useScroll({
    target: compact ? state.wrapperRef : sectionRef,
    offset: ["start 75%", "end 35%"],
  });
  const connectorProgress = useTransform(approachProgress, [0.08, 0.82], [0, 1]);
  const enabled = compact && state.enabled;
  const baselineHeightRef = useRef(0);
  const [detailMaxHeight, setDetailMaxHeight] = useState<number | undefined>(undefined);

  // ارتفاع البطاقة بلا لوحة التفاصيل — يُلتقط كلما أُغلقت اللوحة (وعند
  // التركيب، إذ open تبدأ null)، فيبقى ثابتًا صحيحًا بصرف النظر عن أي مرحلة
  // فُتحت لاحقًا. useLayoutEffect لا useEffect: يُنفَّذ قبل الرسم فلا تظهر
  // اللوحة بارتفاعها الطبيعي للحظة قبل تقييدها. contentRef نفسه المستخدَم في
  // قياس/تفعيل البطاقة داخل useStickySectionCard — لا حاجة لمرجع منفصل.
  useLayoutEffect(() => {
    if (!open && state.contentRef.current) {
      baselineHeightRef.current = state.contentRef.current.scrollHeight;
    }
  }, [open, state.contentRef]);

  // عند فتح مرحلة داخل بطاقة لاصقة، تُحدّ لوحة التفاصيل بارتفاع البطاقة
  // المتبقّي (تمرير داخلي عند الحاجة) بدل تركها تكبر بلا حدود — نموّها كان
  // يُخرج البطاقة عن حدود الشاشة فيُعطّل ثباتها (ResizeObserver في
  // useStickySectionCard يعيد القياس ويكتشف عدم الاتساع)، محدثًا قفزة
  // بصرية. لا قيد على الجوال/اللوحي أو عند تعطيل الثبات: اللوحة تتمدّد
  // بحرّية في التدفّق الطبيعي كسابقًا.
  useLayoutEffect(() => {
    if (!enabled || !open) {
      setDetailMaxHeight(undefined);
      return;
    }
    const compute = () => {
      const available = window.innerHeight - STICKY_TOP_PX - BOTTOM_GAP_PX;
      const DETAIL_MARGIN_TOP = 40; // mt-10
      const SAFETY_BUFFER = 20;
      const budget = available - baselineHeightRef.current - DETAIL_MARGIN_TOP - SAFETY_BUFFER;
      setDetailMaxHeight(Math.max(160, budget));
    };
    compute();
    window.addEventListener("resize", compute);
    return () => window.removeEventListener("resize", compute);
  }, [enabled, open]);

  const section = (
    <section
      ref={sectionRef}
      className={cn(
        "relative isolate overflow-hidden border-y border-hairline bg-gradient-to-b from-[#0b0b1f] via-navy to-[#0b0b1f] text-primary-foreground",
        compact ? "py-10 lg:py-12" : "py-20 lg:py-28",
      )}
    >
      {/* فيكتور خلفية هندسي خفيف */}
      <GeometricShapes tone="dark" className="-right-32 top-10 h-[32rem] w-[32rem]" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow={isEn ? "Our approach" : "نهجنا"}
          title={
            isEn
              ? "Connecting consulting with execution in one system"
              : "نربط الاستشارة بالتنفيذ ضمن منظومة واحدة"
          }
          subtitle={
            isEn
              ? "Instead of multiple providers, our services move through connected stages that turn a need into a measurable operational result."
              : "بدل تعدد المزودين، تمر خدماتنا بمراحل متصلة تحوّل الاحتياج إلى نتيجة تشغيلية قابلة للقياس."
          }
          tone="dark"
          align="start"
        />

        <div className="relative mt-12">
          {/* خط زمني أفقي متحرّك يربط نقاط المراحل على سطح المكتب */}
          <ApproachConnectors nodes={displaySteps.length} className="hidden lg:block" />
          {storyEnabled && (
            <motion.span
              aria-hidden
              style={{ scaleX: connectorProgress, transformOrigin: "right center" }}
              className="pointer-events-none absolute top-[1.45rem] right-[5%] left-[5%] z-[1] hidden h-0.5 bg-secondary shadow-[0_0_16px_rgba(0,102,255,0.55)] lg:block"
            />
          )}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-60px" }}
            variants={approachContainerVariants}
            className="grid gap-8 lg:grid-cols-5 lg:gap-6"
          >
            {displaySteps.map((step, index) => {
              const active = open === step.no;
              return (
                <ApproachStoryStep
                  key={step.no}
                  step={step}
                  index={index}
                  total={displaySteps.length}
                  progress={approachProgress}
                  storyEnabled={storyEnabled}
                  active={active}
                  onToggle={() => setOpen(active ? null : step.no)}
                />
              );
            })}
          </motion.div>
        </div>

        <AnimatePresence initial={false}>
          {selected && (
            <motion.div
              key={selected.no}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              style={detailMaxHeight ? { maxHeight: detailMaxHeight, overflowY: "auto" } : {}}
              className="mt-10"
            >
              <ApproachLead step={selected} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );

  if (!compact) return section;
  return <StickySectionCardShell state={state}>{section}</StickySectionCardShell>;
}

/**
 * لوحة مرحلة "نهجنا" ثنائية الأعمدة على خلفية داكنة: العمود الأيمن (أول في
 * RTL) نموذج التواصل المصغّر بسياق المرحلة، والأيسر محتوى تفصيلي غني
 * بالكلمات المفتاحية عنها. النموذج يمر بمسار submit_lead_draft نفسه، فيُسجَّل
 * في service_requests بـ service=<عنوان المرحلة> و source="integrated-approach".
 */
function ApproachLead({
  step,
}: {
  step: { no: string; title: string; description: string; benefits: string[]; keywords: string[] };
}) {
  const [unlocked, setUnlocked] = useState(false);
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
      {/* العمود الأيمن (أول عنصر في RTL): نموذج التواصل */}
      <motion.div
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
      >
        {unlocked ? (
          <div className="rounded-2xl border border-primary-foreground/20 bg-primary-foreground/5 p-6 text-sm leading-relaxed text-primary-foreground/85">
            {isEn ? (
              <>
                Thanks — we've received your details and the AMA BUSINESS SOLUTIONS team will
                contact you about "{step.title}".{" "}
                <Link
                  to="/solutions"
                  className="font-semibold text-sky underline-offset-4 hover:underline"
                >
                  Browse suggested services
                </Link>
              </>
            ) : (
              <>
                شكرًا لك، وصلتنا بياناتك وسيتواصل معك فريق AMA BUSINESS SOLUTIONS بخصوص «
                {step.title}
                ».{" "}
                <Link
                  to="/solutions"
                  className="font-semibold text-sky underline-offset-4 hover:underline"
                >
                  استعرض الخدمات المقترحة
                </Link>
              </>
            )}
          </div>
        ) : (
          <SmartLeadForm
            context={{
              situation: `approach-${step.no}`,
              service: step.title,
              source: "integrated-approach",
              step: "integrated-approach",
            }}
            intro={
              isEn
                ? "Enter your details to explore the services that fit your situation"
                : "أدخل بياناتك لاستكشاف الخدمات المناسبة لوضعك"
            }
            ctaLabel={isEn ? "Show suggested services" : "عرض الخدمات المقترحة"}
            unlocked={unlocked}
            onUnlock={() => setUnlocked(true)}
            className="border-primary-foreground/20 bg-primary-foreground/5"
          />
        )}
      </motion.div>

      {/* العمود الأيسر: محتوى تفصيلي عن المرحلة */}
      <motion.div
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl border border-primary-foreground/15 bg-primary-foreground/5 p-5 sm:p-6"
      >
        <h3 className="font-display text-lg font-semibold text-primary-foreground sm:text-xl">
          {step.title}
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-primary-foreground/80">
          {step.description}
        </p>
        <ul className="mt-4 space-y-2">
          {step.benefits.map((b) => (
            <li key={b} className="flex items-start gap-2 text-sm text-primary-foreground/80">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" aria-hidden />
              {b}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {step.keywords.map((k) => (
            <span
              key={k}
              className="rounded-full bg-primary-foreground/10 px-3 py-1 text-xs font-semibold text-primary-foreground/90"
            >
              {k}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

export function ProcessTimeline() {
  return (
    <section className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader eyebrow="كيف نعمل" title="رحلة واضحة من الاحتياج إلى التنفيذ" />
        <div className="relative mt-14">
          <span className="absolute inset-x-0 top-5 hidden h-px bg-hairline lg:block" aria-hidden />
          <motion.span
            className="absolute inset-y-auto top-5 hidden h-px origin-right bg-primary lg:block lg:inset-x-0"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 1.2, ease: "easeOut" }}
            aria-hidden
          />
          <ol className="grid gap-8 lg:grid-cols-5">
            {processSteps.map((s, i) => (
              <Reveal key={s.no} delay={i * 0.08}>
                <li className="relative flex gap-4 lg:block">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-primary bg-background text-xs font-bold text-primary">
                    {s.no}
                  </span>
                  <div className="lg:mt-5">
                    <h3 className="text-base font-bold text-navy">{s.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function ProjectStages() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="نقطة البداية"
          title="أين أنت الآن؟"
          subtitle="اختر مرحلتك لتظهر لك الحلول المناسبة."
        />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {projectStages.map((s, i) => {
            const isOpen = open === s.id;
            return (
              <Reveal key={s.id} delay={i * 0.05}>
                <motion.button
                  type="button"
                  whileHover={{ y: -6 }}
                  onClick={() => setOpen(isOpen ? null : s.id)}
                  aria-expanded={isOpen}
                  className={cn(
                    "flex h-full w-full flex-col rounded-3xl border p-6 text-start transition-shadow",
                    isOpen
                      ? "border-primary bg-sky shadow-lift"
                      : "border-hairline bg-background shadow-soft hover:shadow-lift",
                  )}
                >
                  <h3 className="text-lg font-bold text-navy">{s.title}</h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.ul
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        {s.services.map((x) => (
                          <li key={x} className="mt-2 flex items-center gap-2 text-sm text-navy/80">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden />
                            {x}
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                  <span className="mt-6 text-sm font-semibold text-primary">
                    {isOpen ? "إخفاء الحلول" : "عرض الحلول المناسبة"}
                  </span>
                </motion.button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function SystemsCarousel() {
  const c = useHorizontalCarousel({ autoPlay: false, loop: false });
  return (
    <section id="systems" className="bg-mist py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="البرامج والأنظمة"
          title="اختر الأدوات المناسبة قبل أن تستثمر فيها"
          subtitle="نرشّح الأنظمة حسب احتياجك، وندرّب فريقك على استخدامها."
          align="start"
          action={
            <CarouselArrows
              onPrev={c.prev}
              onNext={c.next}
              atStart={c.atStart}
              atEnd={c.atEnd}
              className="hidden md:flex"
            />
          }
        />
      </div>
      <div
        ref={c.ref}
        tabIndex={0}
        role="region"
        aria-label="البرامج والأنظمة"
        onKeyDown={c.onKeyDown}
        {...c.hoverProps}
        className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 outline-none sm:px-6"
      >
        <div
          className="hidden shrink-0 lg:block lg:w-[max(0px,calc((100vw-80rem)/2))]"
          aria-hidden
        />
        {systems.map((s, i) => (
          <motion.article
            key={s.title}
            data-slide
            whileHover={{ y: -5 }}
            className="w-[76vw] shrink-0 snap-start overflow-hidden rounded-3xl border border-hairline bg-background shadow-soft sm:w-[21rem]"
          >
            <img
              src={s.image}
              alt={s.alt}
              loading="lazy"
              width={800}
              height={600}
              className="h-40 w-full object-cover"
            />
            <div className="p-5">
              <span className="text-xs font-semibold text-primary">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-1 text-base font-bold text-navy">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
