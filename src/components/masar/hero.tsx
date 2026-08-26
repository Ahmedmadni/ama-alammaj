import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import heroWide from "@/assets/hero-wide.jpg";
import heroWideEn from "@/assets/hero-wide-en.jpg";
import { trustStrip } from "@/data/site";
import { HeroBackground } from "@/components/ui/vectors";
import { useLanguage } from "@/lib/i18n";
import { motionDistance, motionDuration, motionEase } from "@/lib/motion-tokens";
import { useScrollStoryEnabled } from "./stacked-sections";

const chips = ["فكرة", "هوية", "موقع", "نظام", "تسويق", "نمو"];
const chipsEn = ["Idea", "Identity", "Website", "System", "Marketing", "Growth"];

const journeyMap = [
  { no: "01", ar: "نرتّب الأولويات", en: "Set priorities" },
  { no: "02", ar: "نبني الأساس", en: "Build the foundation" },
  { no: "03", ar: "نطلق ونقيس", en: "Launch and measure" },
] as const;

export function Hero() {
  const { language } = useLanguage();
  const isEn = language === "en";
  const sectionRef = useRef<HTMLElement>(null);
  const storyEnabled = useScrollStoryEnabled(768);

  // انتقال تسليم خفيف بين الهيرو والقسم التالي: أثناء تمرير ارتفاع الهيرو
  // نفسه فقط (لا تثبيت/pin)، يخفت المحتوى ويرتفع قليلًا فيشعر الانتقال
  // بالنية دون تأخير وصول الزائر إلى المحتوى أو حجب الأزرار. يُعطَّل على
  // الجوال وعند تفعيل تقليل الحركة (راجع useScrollStoryEnabled).
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const contentOpacity = useTransform(scrollYProgress, [0, 0.65, 1], [1, 1, 0.7]);
  const contentY = useTransform(scrollYProgress, [0, 0.65, 1], [0, 0, motionDistance.heroExit]);
  const contentScale = useTransform(scrollYProgress, [0, 0.65, 1], [1, 1, 0.99]);
  const mediaY = useTransform(scrollYProgress, [0, 1], [0, 18]);

  return (
    <section ref={sectionRef} className="relative isolate min-h-[92vh] w-full overflow-hidden">
      <motion.img
        key={isEn ? "en" : "ar"}
        src={isEn ? heroWideEn : heroWide}
        alt={
          isEn
            ? "Saudi businessmen collaborating on a laptop in a modern Riyadh office"
            : "رجال أعمال سعوديون يعملون معًا على حاسب محمول في مكتب حديث بالرياض"
        }
        width={1920}
        height={1088}
        initial={{ scale: 1.08, opacity: 0.85 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: motionDuration.hero, ease: motionEase }}
        style={storyEnabled ? { y: mediaY } : {}}
        className={`img-editorial absolute inset-0 -z-20 h-full w-full object-cover ${
          isEn ? "object-[70%_center]" : "object-[30%_center]"
        }`}
      />
      {/* فيكتور خلفية الهيرو أسفل التدرّج مباشرة، فيخفت تحته حيث يقع النص. */}
      <HeroBackground className="-z-[15]" />
      {/* التدرّج يبدأ من جهة النص: يمينًا في العربية ويسارًا في الإنجليزية. */}
      <div
        className={
          isEn
            ? "absolute inset-0 -z-10 bg-[linear-gradient(90deg,oklch(0.303_0.087_255.9/0.94)_0%,oklch(0.303_0.087_255.9/0.8)_38%,oklch(0.303_0.087_255.9/0.3)_68%,transparent_100%)]"
            : "absolute inset-0 -z-10 bg-[linear-gradient(270deg,oklch(0.303_0.087_255.9/0.94)_0%,oklch(0.303_0.087_255.9/0.8)_38%,oklch(0.303_0.087_255.9/0.3)_68%,transparent_100%)]"
        }
        aria-hidden
      />
      <div
        className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-[linear-gradient(180deg,transparent,oklch(0.303_0.087_255.9/0.6))]"
        aria-hidden
      />

      <div className="relative mx-auto flex min-h-[92vh] max-w-7xl flex-col justify-center px-4 pt-32 pb-20 sm:px-6 lg:pt-40 lg:pb-24">
        <motion.div
          style={storyEnabled ? { opacity: contentOpacity, y: contentY, scale: contentScale } : {}}
          className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16"
        >
          <div className="max-w-2xl">
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: motionEase }}
              className="mb-6 inline-flex items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-primary-foreground/90 backdrop-blur-md"
            >
              <span className="relative flex h-2.5 w-2.5" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky opacity-60" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sky" />
              </span>
              {isEn ? "Business growth, designed as one system" : "نمو الأعمال، مصمم كمنظومة واحدة"}
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.1, ease: motionEase }}
              className="font-display text-shadow-hero max-w-[14ch] text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.3] tracking-[-0.03em] text-balance text-primary-foreground"
            >
              {isEn ? (
                <>
                  Everything your business needs
                  <br />
                  <span className="text-sky">to launch and grow…</span>
                  <br />
                  in one place
                </>
              ) : (
                <>
                  كل ما يحتاجه مشروعك
                  <br />
                  <span className="text-sky">للانطلاق والنمو…</span>
                  <br />
                  في مكان واحد
                </>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.36, ease: motionEase }}
              className="text-shadow-hero mt-7 max-w-[38rem] text-[0.95rem] leading-[2] text-pretty text-primary-foreground/90 sm:text-[1.0625rem]"
            >
              {isEn
                ? "We help startups and small businesses build an organized foundation, craft a professional presence, choose the right solutions, and grow through an integrated system combining structure, technology, design, marketing, and operational support."
                : "نساعد الشركات الناشئة والمنشآت الصغيرة على بناء أساس منظم، وصناعة حضور احترافي، واختيار الحلول المناسبة، وتطوير أعمالها من خلال منظومة متكاملة تجمع بين التنظيم والتقنية والتصميم والتسويق ودعم التشغيل."}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5, ease: motionEase }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <motion.a
                href="#cta"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground ring-2 ring-primary-foreground/45 shadow-lift transition-colors hover:bg-secondary hover:ring-primary-foreground/60"
              >
                {isEn ? "Start your journey" : "ابدأ رحلة مشروعك"}
              </motion.a>
              <motion.a
                href="#solutions"
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.25 }}
                className="rounded-full border border-white/35 bg-white/10 px-7 py-3.5 text-sm font-semibold text-primary-foreground text-shadow-hero backdrop-blur transition-colors hover:bg-white/20"
              >
                {isEn ? "Explore solutions" : "استكشف الحلول"}
              </motion.a>
            </motion.div>

            <div className="mt-10 flex flex-wrap gap-2">
              {(isEn ? chipsEn : chips).map((c, i) => (
                <motion.span
                  key={c}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.62 + i * 0.06 }}
                  className="text-shadow-hero rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-primary-foreground backdrop-blur"
                >
                  {c}
                </motion.span>
              ))}
            </div>
          </div>

          <motion.aside
            initial={{ opacity: 0, x: isEn ? 32 : -32, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.28, ease: motionEase }}
            className="relative hidden lg:block"
            aria-label={isEn ? "AMA delivery journey" : "مسار عمل AMA"}
          >
            <div className="absolute -inset-8 rounded-full bg-primary/25 blur-3xl" aria-hidden />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/20 bg-navy/55 p-5 shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div>
                  <span className="block text-[0.65rem] font-bold uppercase tracking-[0.2em] text-sky">
                    AMA / GROWTH MAP
                  </span>
                  <span className="mt-1 block text-sm font-semibold text-primary-foreground">
                    {isEn ? "From need to measurable result" : "من الاحتياج إلى نتيجة قابلة للقياس"}
                  </span>
                </div>
                <span className="grid h-10 w-10 place-items-center rounded-full border border-sky/40 bg-sky/10 text-xs font-black text-sky">
                  360°
                </span>
              </div>
              <div className="relative mt-5">
                <span
                  className="absolute top-7 bottom-7 right-[1.45rem] w-px bg-gradient-to-b from-sky via-white/25 to-transparent"
                  aria-hidden
                />
                <ol className="space-y-3">
                  {journeyMap.map((item, index) => (
                    <motion.li
                      key={item.no}
                      initial={{ opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.45, delay: 0.58 + index * 0.12, ease: motionEase }}
                      className="relative flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.07] p-3.5"
                    >
                      <span className="relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-primary text-xs font-black tabular-nums text-primary-foreground shadow-lg shadow-primary/30">
                        {item.no}
                      </span>
                      <span>
                        <span className="block text-sm font-bold text-primary-foreground">
                          {isEn ? item.en : item.ar}
                        </span>
                        <span className="mt-1 block text-xs text-primary-foreground/60">
                          {isEn
                            ? ["Strategy", "Design + technology", "Operation + growth"][index]
                            : ["استراتيجية واضحة", "تصميم + تقنية", "تشغيل + نمو"][index]}
                        </span>
                      </span>
                    </motion.li>
                  ))}
                </ol>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  ["01", isEn ? "Partner" : "شريك"],
                  ["06", isEn ? "Disciplines" : "تخصصات"],
                  ["∞", isEn ? "Growth" : "نمو"],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-xl bg-white/[0.06] px-2 py-3">
                    <span className="block text-lg font-black text-sky">{value}</span>
                    <span className="block text-[0.65rem] text-primary-foreground/60">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.aside>
        </motion.div>
      </div>

      <motion.a
        href="#challenges"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.1, duration: 0.5 }}
        className="absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[0.65rem] font-semibold text-primary-foreground/60 md:flex"
      >
        {isEn ? "Discover the journey" : "اكتشف الرحلة"}
        <span
          className="flex h-8 w-5 justify-center rounded-full border border-white/30 p-1"
          aria-hidden
        >
          <motion.span
            className="h-1.5 w-1.5 rounded-full bg-sky"
            animate={{ y: [0, 12, 0], opacity: [1, 0.35, 1] }}
            transition={{ duration: 1.7, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
      </motion.a>
    </section>
  );
}

export function TrustStrip() {
  const { language } = useLanguage();
  const isEn = language === "en";
  return (
    <section
      aria-label={isEn ? "Reasons to work with AMA" : "مزايا العمل مع AMA"}
      className="relative border-b border-hairline bg-background py-5"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 sm:px-6 lg:grid-cols-4">
        {trustStrip.map((item, i) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
            className="group relative overflow-hidden rounded-2xl border border-hairline bg-background p-4 shadow-soft transition-[transform,border-color,box-shadow] hover:-translate-y-1 hover:border-primary/25 hover:shadow-lift sm:p-5"
          >
            <span
              className="absolute -left-2 -top-4 font-display text-6xl font-black text-primary/[0.045]"
              aria-hidden
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="mb-3 flex items-center gap-2" aria-hidden>
              <span className="h-2 w-2 rounded-full bg-primary transition-transform group-hover:scale-150" />
              <span className="h-px w-8 bg-primary/25" />
            </span>
            <span className="relative text-sm font-bold text-navy">
              {isEn ? item.titleEn : item.title}
            </span>
            <span className="relative mt-1 block text-xs leading-relaxed text-muted-foreground">
              {isEn ? item.descEn : item.desc}
            </span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
