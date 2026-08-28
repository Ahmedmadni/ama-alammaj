import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";
import { Link } from "@tanstack/react-router";
import { Mail, Phone } from "lucide-react";
import ctaImage from "@/assets/cta-professional.jpg";
import { stats, legalNote, legalNoteEn } from "@/data/site";
import { useSiteSettings, type SiteSettingsKey } from "@/lib/site-settings";
import { CommercialRegisterModal } from "@/components/ui/commercial-register-modal";
import { CallToActionBackground } from "@/components/ui/vectors";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  motionDistance,
  motionDuration,
  motionEase,
  useReducedMotionSafe,
} from "@/lib/motion-tokens";
import { trackUiEvent } from "@/lib/ui-analytics";
import { Logo } from "./navigation";
import { useStickySectionCard } from "./stacked-sections";

const footerSocials: { key: SiteSettingsKey; label: string }[] = [
  { key: "linkedin", label: "in" },
  { key: "twitter", label: "X" },
  { key: "instagram", label: "ig" },
  { key: "youtube", label: "yt" },
];

function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduceMotion = useReducedMotionSafe();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduceMotion) {
      setN(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - start) / (motionDuration.counter * 1000), 1);
      setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduceMotion, value]);
  return <span ref={ref}>+{n}</span>;
}

export function StatsBar() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: "-80px" });
  const reduceMotion = useReducedMotionSafe();

  return (
    <section
      ref={sectionRef}
      aria-labelledby="results-title"
      className="relative overflow-hidden py-16 lg:py-24"
    >
      <span
        className="pointer-events-none absolute -right-24 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full bg-primary/[0.045] blur-3xl"
        aria-hidden
      />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
              <span className="h-px w-7 bg-primary" aria-hidden />
              {isEn ? "Impact beyond delivery" : "أثر يتجاوز التسليم"}
            </span>
            <h2
              id="results-title"
              className="font-display mt-4 max-w-[18ch] text-[clamp(1.7rem,3vw,2.4rem)] font-semibold leading-[1.3] tracking-[-0.025em] text-balance text-navy"
            >
              {isEn
                ? "Results we build with our partners at every stage"
                : "نتائج نصنعها مع شركائنا في كل مرحلة"}
            </h2>
          </div>
          <p className="max-w-xl text-sm leading-[1.9] text-pretty text-muted-foreground sm:text-base">
            {isEn
              ? "We don't treat a service as a one-off task; we connect the decision to execution and follow-up until the work becomes a clearer foundation for growth."
              : "لا نتعامل مع الخدمة كمهمة منفصلة؛ نربط القرار بالتنفيذ والمتابعة حتى يتحول العمل إلى أساس أوضح للنمو."}
          </p>
        </div>

        <div className="relative isolate overflow-hidden rounded-[2rem] bg-navy p-3 shadow-lift sm:p-4">
          <span
            className="pointer-events-none absolute -left-16 -top-20 -z-10 h-72 w-72 rounded-full border-[3rem] border-white/[0.035]"
            aria-hidden
          />
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {stats.map((s, index) => (
              <motion.div
                key={s.label}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                {...(inView ? { animate: { opacity: 1, y: 0 } } : {})}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { duration: motionDuration.reveal, delay: index * 0.07, ease: motionEase }
                }
                className="group relative overflow-hidden rounded-2xl border border-primary-foreground/10 bg-primary-foreground/[0.055] p-5 text-start transition-colors hover:bg-primary-foreground/[0.085] sm:p-7"
              >
                <span
                  className="absolute -left-1 -top-4 font-display text-6xl font-black tabular-nums text-primary-foreground/[0.045]"
                  aria-hidden
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="relative block text-3xl font-black tabular-nums text-primary-foreground lg:text-4xl">
                  <Counter value={s.value} />
                </span>
                <span className="relative mt-3 block min-h-10 text-xs leading-relaxed text-primary-foreground/70 lg:text-sm">
                  {isEn ? s.labelEn : s.label}
                </span>
                <span
                  className="relative mt-5 block h-1 w-full overflow-hidden rounded-full bg-primary-foreground/10"
                  aria-hidden
                >
                  <motion.span
                    className="block h-full origin-right rounded-full bg-sky"
                    initial={false}
                    animate={{ scaleX: inView ? 1 : 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            duration: motionDuration.reveal,
                            delay: index * 0.08,
                            ease: motionEase,
                          }
                    }
                  />
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function PartnerMarquee() {
  const reduceMotion = useReducedMotionSafe();
  const items = Array.from({ length: 8 }, (_, i) => `شريك ${i + 1}`);
  const all = [...items, ...items];
  return (
    <section className="border-y border-hairline bg-mist py-10">
      <p className="text-center text-sm font-semibold text-muted-foreground">يثقون بنا</p>
      <div className="group mt-6 overflow-hidden">
        <motion.div
          className="flex w-max items-center gap-10"
          {...(reduceMotion
            ? {}
            : {
                animate: { x: ["0%", "-50%"] },
                transition: { duration: 40, repeat: Infinity, ease: "linear" as const },
              })}
        >
          {all.map((p, i) => (
            <span
              key={`${p}-${i}`}
              className="grid h-12 w-36 shrink-0 place-items-center rounded-xl border border-hairline bg-background text-xs font-semibold text-muted-foreground"
            >
              {p}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

export function CTASection({ stickyCard = false }: { stickyCard?: boolean }) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const ctaSteps = isEn
    ? ["We understand the need", "We set the priority", "We suggest the path"]
    : ["نفهم الاحتياج", "نرتّب الأولوية", "نقترح المسار"];
  const state = useStickySectionCard();
  const sectionRef = useRef<HTMLElement>(null);
  const ctaInView = useInView(sectionRef, { once: true, margin: "-35% 0px" });
  const enabled = stickyCard && state.enabled;
  const reduceMotion = useReducedMotionSafe();
  const reveal = (delay: number) =>
    reduceMotion ? { duration: 0 } : { duration: motionDuration.reveal, delay, ease: motionEase };

  useEffect(() => {
    if (ctaInView) {
      trackUiEvent("cta_view", { placement: "closing", path: window.location.pathname });
    }
  }, [ctaInView]);

  const inner = (
    <>
      {/* شبكة عقد مترابطة تعبّر عن تكامل الحلول خلف محتوى الدعوة للتواصل */}
      <CallToActionBackground />
      <svg
        viewBox="0 0 1200 200"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full text-primary-foreground/5"
        aria-hidden
      >
        <path
          fill="currentColor"
          d="M0 200V120h60V90h40v30h50V60h30v60h60V40h40v80h70V70h50v50h60V20h30v100h70V80h40v40h60V50h35v70h60v-40h45v40h60V95h40v25h60V60h45v140z"
        />
      </svg>

      <div className="relative grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-[1.1fr_0.9fr] lg:p-16">
        <motion.div
          initial={reduceMotion ? false : "hidden"}
          whileInView="visible"
          viewport={{ once: true, margin: "-60px" }}
        >
          <motion.span
            variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}
            transition={reveal(0)}
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/[0.06] px-4 py-2 text-xs font-bold text-sky"
          >
            <span className="h-2 w-2 rounded-full bg-sky" aria-hidden />
            {isEn
              ? "Your next step starts with clarity, not a complex commitment"
              : "خطوتك التالية تبدأ بوضوح، لا بالتزام معقّد"}
          </motion.span>
          <motion.h2
            variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }}
            transition={reveal(0)}
            className="max-w-[18ch] text-[clamp(1.75rem,3.4vw,2.5rem)] font-semibold leading-[1.3] tracking-[-0.025em] text-balance text-primary-foreground"
          >
            {isEn
              ? "Is your project ready for the next stage?"
              : "هل مشروعك مستعد للمرحلة التالية؟"}
          </motion.h2>
          <motion.p
            variants={{ hidden: { opacity: 0, y: 14 }, visible: { opacity: 1, y: 0 } }}
            transition={reveal(0.08)}
            className="mt-5 max-w-[38rem] text-[0.95rem] leading-[1.9] text-pretty text-primary-foreground/75 sm:text-base"
          >
            {isEn
              ? "Start by assessing your project's needs, and let us help you set priorities and choose the right next step."
              : "ابدأ بتقييم احتياجات مشروعك، ودعنا نساعدك على ترتيب الأولويات واختيار الخطوة المناسبة."}
          </motion.p>
          <motion.ol
            variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
            transition={reveal(0.13)}
            className="mt-6 grid grid-cols-3 gap-2"
          >
            {ctaSteps.map((label, index) => (
              <li
                key={label}
                className="rounded-xl border border-primary-foreground/10 bg-primary-foreground/[0.045] px-2 py-3 text-center text-[0.68rem] font-semibold leading-relaxed text-primary-foreground/70 sm:text-xs"
              >
                <span className="mb-1 block font-display text-xs font-black tabular-nums text-sky">
                  0{index + 1}
                </span>
                {label}
              </li>
            ))}
          </motion.ol>
          <motion.div
            variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
            transition={reveal(0.22)}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Link
              to="/request"
              onClick={() =>
                trackUiEvent("cta_click", {
                  placement: "closing",
                  path: window.location.pathname,
                  action: "request",
                })
              }
              className="inline-flex rounded-full bg-primary-foreground px-7 py-3.5 text-sm font-bold text-navy transition-transform hover:-translate-y-0.5"
            >
              {isEn ? "Book an intro session" : "احجز جلسة تعريفية"}
            </Link>
            <Link
              to="/solutions"
              onClick={() =>
                trackUiEvent("cta_click", {
                  placement: "closing",
                  path: window.location.pathname,
                  action: "solutions",
                })
              }
              className="inline-flex rounded-full border border-primary-foreground/25 bg-primary-foreground/5 px-7 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-foreground/10"
            >
              {isEn ? "Explore solutions first" : "استكشف الحلول أولًا"}
            </Link>
          </motion.div>
        </motion.div>
        <div className="overflow-hidden rounded-3xl border border-primary-foreground/10">
          <motion.img
            src={ctaImage}
            alt={
              isEn
                ? "A Saudi businessman working on a laptop in a modern Riyadh office"
                : "رجل أعمال سعودي يعمل على حاسب محمول في مكتب حديث بالرياض"
            }
            loading="lazy"
            width={1200}
            height={912}
            initial={reduceMotion ? false : { scale: 1.045, opacity: 0.82 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={reveal(0.08)}
            className="img-editorial h-64 w-full object-cover lg:h-80"
          />
        </div>
      </div>
    </>
  );

  return (
    <section ref={sectionRef} id="cta" className="py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {stickyCard ? (
          // بطاقة الرئيسية الختامية: تبقى ثابتة قليلًا ثم يعلوها الفوتر
          // طبيعيًا. تحافظ على عرضها المحدود بـmax-w-7xl (لا تمتد شبه ملء
          // الشاشة كبقية البطاقات) لأن هذا هو التصميم المعتمد لهذا القسم.
          <div ref={state.wrapperRef} style={state.wrapperStyle}>
            <div className={cn(enabled && "sticky")} style={state.stickyStyle}>
              <motion.div
                ref={state.contentRef}
                style={{
                  transformOrigin: "center top",
                  ...(enabled ? { scale: state.scale, y: state.y } : {}),
                }}
                className="relative isolate overflow-hidden rounded-[2.5rem] bg-navy shadow-lift"
              >
                {inner}
                {enabled && (
                  <motion.span
                    aria-hidden
                    style={{ opacity: state.veilOpacity }}
                    className="pointer-events-none absolute inset-0 z-10 bg-navy"
                  />
                )}
              </motion.div>
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: motionDistance.reveal, scale: 0.985 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: motionDuration.reveal, ease: motionEase }}
            className="relative isolate overflow-hidden rounded-[2.5rem] bg-navy shadow-lift"
          >
            {inner}
          </motion.div>
        )}
      </div>
    </section>
  );
}

export function Footer() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const settings = useSiteSettings();
  const activeSocials = footerSocials.filter((s) => settings[s.key]);
  const phoneHref = settings.phone.replace(/[^+\d]/g, "");
  const reduceMotion = useReducedMotionSafe();
  const footerItem = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: motionDuration.reveal, ease: motionEase },
    },
  };
  return (
    <>
      <TrustBadgesBar />
      <footer className="relative bg-navy pt-16">
        {/* دعوة عمل واضحة داخل الفوتر نفسه — يظهر في كل صفحة بصرف النظر عن
            وجود CTASection أعلاها؛ "طلب خدمة" هنا زر كامل بعنوان ونص مساند،
            لا رابطًا نصيًا صغيرًا فقط كما كان أسفل الفوتر سابقًا. */}
        <div className="border-b border-primary-foreground/10 pb-10">
          <div className="mx-auto flex max-w-7xl flex-col items-start gap-5 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="font-display text-xl font-bold text-primary-foreground sm:text-2xl">
                {isEn ? "Ready to request a service?" : "جاهز لطلب خدمة؟"}
              </h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-primary-foreground/65">
                {isEn
                  ? "Tell us what you need and our team will get back to you with a clear next step."
                  : "أخبرنا باحتياجك وسيعود إليك فريقنا بخطوة عملية واضحة."}
              </p>
            </div>
            <Link
              to="/request"
              data-floating-contact-barrier="footer-cta"
              className="inline-flex w-full items-center justify-center rounded-full bg-primary-foreground px-8 py-3.5 text-sm font-bold text-navy transition-colors hover:bg-white sm:w-auto sm:shrink-0"
            >
              {isEn ? "Request Service" : "طلب خدمة"}
            </Link>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
          <motion.div
            initial={reduceMotion ? false : "hidden"}
            whileInView="visible"
            viewport={{ once: true, margin: "-40px" }}
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: motionDuration.micro } },
            }}
            className="grid grid-cols-2 gap-x-6 gap-y-9 border-b border-primary-foreground/10 pb-10 lg:grid-cols-[1.25fr_repeat(4,1fr)] lg:gap-x-8 lg:gap-y-0"
          >
            <motion.div variants={footerItem} className="col-span-2 lg:col-span-1">
              {/* الفوتر خلفيته داكنة (bg-navy)؛ tone="dark" مخصّص للعكس (نص داكن
                على خلفية فاتحة) وكان يجعل اسم الشركة بلون قريب من الخلفية. */}
              <Logo tone="light" />
              <p className="mt-4 max-w-xs text-sm leading-[1.85] text-pretty text-primary-foreground/65">
                {isEn
                  ? "AMA BUSINESS SOLUTIONS helps startups and small businesses launch, get organized, and grow through an integrated system."
                  : "AMA BUSINESS SOLUTIONS تساعد الشركات الناشئة والمنشآت الصغيرة على الانطلاق والتنظيم والنمو من خلال منظومة متكاملة."}
              </p>
              {/* صف تواصل مدمج: أيقونة + القيمة مباشرة بلا صناديق حدود/خلفية
                  منفصلة وبلا تسمية نصية مكرّرة (الأيقونة تكفي) — أخف وزنًا
                  وأقل ارتفاعًا رأسيًا من التصميم السابق (شارتان منفصلتان)،
                  ويلتف تلقائيًا على الشاشات الضيقة بلا تراكب. ≥44px ارتفاع
                  لمسة فعلي عبر min-h-11 رغم الشكل المدمج بصريًا. */}
              <div className="mt-5 -ms-2 flex flex-wrap items-center gap-x-1 gap-y-1">
                <a
                  href={`tel:${phoneHref}`}
                  aria-label={isEn ? `Call us: ${settings.phone}` : `اتصل بنا: ${settings.phone}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-primary-foreground/80 transition-colors hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
                >
                  <Phone
                    className="h-4 w-4 shrink-0 text-secondary"
                    strokeWidth={1.8}
                    aria-hidden
                  />
                  <span dir="ltr" className="text-[13px] font-semibold">
                    {settings.phone}
                  </span>
                </a>
                <a
                  href={`mailto:${settings.email}`}
                  aria-label={
                    isEn ? `Email: ${settings.email}` : `البريد الإلكتروني: ${settings.email}`
                  }
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-primary-foreground/80 transition-colors hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
                >
                  <Mail className="h-4 w-4 shrink-0 text-secondary" strokeWidth={1.8} aria-hidden />
                  <span dir="ltr" className="text-[13px] font-semibold">
                    {settings.email}
                  </span>
                </a>
              </div>
            </motion.div>

            <motion.div variants={footerItem}>
              <h3 className="text-[13px] font-bold tracking-tight text-primary-foreground">
                {isEn ? "Company" : "الشركة"}
              </h3>
              <ul className="mt-4 space-y-2">
                <li>
                  <Link
                    to="/why-us"
                    className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                  >
                    {isEn ? "Why AMA BUSINESS SOLUTIONS" : "لماذا AMA BUSINESS SOLUTIONS"}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/portfolio"
                    className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                  >
                    {isEn ? "Our Work" : "أعمالنا"}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/blog"
                    className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                  >
                    {isEn ? "Blog" : "المدوّنة"}
                  </Link>
                </li>
              </ul>
            </motion.div>

            <motion.div variants={footerItem}>
              <h3 className="text-[13px] font-bold tracking-tight text-primary-foreground">
                {isEn ? "Solutions" : "الحلول"}
              </h3>
              <ul className="mt-4 space-y-2">
                {(
                  [
                    {
                      label: "الدعم الإداري والتشغيلي",
                      labelEn: "Admin & Operations Support",
                      slug: "admin-operations-support",
                    },
                    {
                      label: "التسويق وأبحاث السوق",
                      labelEn: "Marketing & Market Research",
                      slug: "marketing-market-research",
                    },
                    {
                      label: "الذكاء الاصطناعي والحلول الرقمية",
                      labelEn: "AI & Digital Solutions",
                      slug: "ai-digital-solutions",
                    },
                  ] as const
                ).map((l) => (
                  <li key={l.slug}>
                    <Link
                      to="/solutions/$slug"
                      params={{ slug: l.slug }}
                      className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                    >
                      {isEn ? l.labelEn : l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.div variants={footerItem}>
              <h3 className="text-[13px] font-bold tracking-tight text-primary-foreground">
                {isEn ? "Systems & Software" : "البرامج والأنظمة"}
              </h3>
              <ul className="mt-4 space-y-2">
                <li>
                  <Link
                    to="/systems"
                    className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                  >
                    {isEn ? "Systems & Software" : "البرامج والأنظمة"}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/solutions"
                    className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                  >
                    {isEn ? "All solutions" : "كل الحلول"}
                  </Link>
                </li>
              </ul>
            </motion.div>

            <motion.div variants={footerItem}>
              <h3 className="text-[13px] font-bold tracking-tight text-primary-foreground">
                {isEn ? "Legal" : "قانوني"}
              </h3>
              <ul className="mt-4 space-y-2">
                <li>
                  <Link
                    to="/privacy"
                    className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                  >
                    {isEn ? "Privacy Policy" : "سياسة الخصوصية"}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms"
                    className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                  >
                    {isEn ? "Terms & Conditions" : "الشروط والأحكام"}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/service-scope"
                    className="text-sm text-primary-foreground/60 transition-colors hover:text-primary-foreground"
                  >
                    {isEn ? "Scope of Services" : "نطاق الخدمات"}
                  </Link>
                </li>
              </ul>
            </motion.div>
          </motion.div>

          <div className="flex flex-col gap-5 py-7 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium text-primary-foreground/55">
                {isEn
                  ? "All rights reserved © AMA BUSINESS SOLUTIONS"
                  : "جميع الحقوق محفوظة © AMA BUSINESS SOLUTIONS"}
              </p>
              <p className="max-w-xl text-[11px] leading-relaxed text-primary-foreground/40">
                {isEn ? legalNoteEn : legalNote}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {activeSocials.length > 0 && (
                <div className="flex gap-2">
                  {activeSocials.map((s) => (
                    <a
                      key={s.key}
                      href={settings[s.key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.key}
                      className="grid h-8 w-8 place-items-center rounded-lg bg-primary-foreground/10 text-xs font-bold text-primary-foreground/80 transition-colors hover:bg-primary-foreground/20 hover:text-primary-foreground"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              )}
              <Link
                to="/request"
                data-floating-contact-barrier="footer-cta"
                className="inline-flex items-center justify-center rounded-full bg-primary-foreground px-5 py-2.5 text-xs font-bold text-navy transition-colors hover:bg-white sm:text-sm"
              >
                {isEn ? "Request Service" : "طلب خدمة"}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}

/**
 * شريط شعارات الثقة (المركز السعودي للأعمال، رؤية 2030، زاتكا، السجل
 * التجاري) — يُعرض في منطقة فاتحة مستقلة أعلى الفوتر مباشرة، لا داخله. صفّه
 * الداخلي بـ dir="ltr" صراحةً للتحكم الموضعي الثابت (رؤية 2030 أقصى اليمين
 * دائمًا)، بصرف النظر عن اتجاه الصفحة؛ النصوص العربية داخله تحافظ على
 * اتجاهها الصحيح عبر dir="rtl" محلي.
 */
function TrustBadgesBar() {
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <section className="relative border-t border-hairline bg-background py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div dir="ltr" className="flex flex-col items-center gap-8 sm:flex-row sm:justify-between">
          <div className="flex flex-wrap items-center justify-center gap-6">
            <a
              href="https://www.saudi.gov.sa/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="المركز السعودي للأعمال"
              itemScope
              itemType="https://schema.org/GovernmentOrganization"
              className="opacity-80 transition-opacity hover:opacity-100"
            >
              <img
                src="/saudi-business-center.png"
                alt="المركز السعودي للأعمال - Saudi Business Center"
                loading="lazy"
                width={120}
                height={40}
                itemProp="logo"
                className="h-8 w-auto object-contain sm:h-10"
              />
              <meta itemProp="name" content="المركز السعودي للأعمال" />
              <meta itemProp="url" content="https://www.saudi.gov.sa/" />
            </a>

            <a
              href="https://zatca.gov.sa/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="هيئة الزكاة والضريبة والجمارك"
              itemScope
              itemType="https://schema.org/GovernmentOrganization"
              className="opacity-80 transition-opacity hover:opacity-100"
            >
              <img
                src="/zatca.png"
                alt="هيئة الزكاة والضريبة والجمارك - ZATCA"
                loading="lazy"
                width={120}
                height={40}
                itemProp="logo"
                className="h-8 w-auto object-contain sm:h-10"
              />
              <meta itemProp="name" content="هيئة الزكاة والضريبة والجمارك" />
              <meta itemProp="url" content="https://zatca.gov.sa/" />
            </a>

            <CommercialRegisterModal />
          </div>

          <a
            href="https://www.vision2030.gov.sa/"
            target="_blank"
            rel="noopener noreferrer"
            itemScope
            itemType="https://schema.org/Organization"
            className="flex items-center gap-3 opacity-90 transition-opacity hover:opacity-100"
          >
            <img
              src="/vision-2030-logo.svg"
              alt="رؤية المملكة العربية السعودية 2030 - Vision 2030"
              loading="lazy"
              width={100}
              height={36}
              itemProp="logo"
              className="h-8 w-auto object-contain sm:h-9"
            />
            <span
              dir={isEn ? "ltr" : "rtl"}
              itemProp="description"
              className={cn(
                "max-w-[220px] text-xs leading-snug text-muted-foreground",
                isEn ? "text-left" : "text-right",
              )}
            >
              {isEn
                ? "Saudi Vision 2030 - Partner in achieving sustainable development"
                : "رؤية المملكة 2030 - شريك في تحقيق التنمية المستدامة"}
            </span>
            <meta itemProp="name" content="رؤية السعودية 2030" />
            <meta itemProp="url" content="https://www.vision2030.gov.sa/" />
          </a>
        </div>
      </div>
    </section>
  );
}
