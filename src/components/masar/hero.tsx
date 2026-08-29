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
      <HeroBackground className="-z-[15]" />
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
          className="max-w-3xl"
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
              className="font-display text-shadow-hero max-w-[14ch] text-[clamp(2rem,4.2vw,3rem)] font-semibold leading-[1.22] tracking-[-0.03em] text-balance text-primary-foreground"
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

export function GrowthMap() {
  const { language } = useLanguage();
  const isEn = language === "en";

  return (
    <section
      aria-label={isEn ? "AMA delivery journey" : "مسار عمل AMA"}
      className="bg-background py-8 sm:py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: motionDuration.reveal, ease: motionEase }}
          className="overflow-hidden rounded-[2rem] border border-hairline bg-navy p-6 shadow-lift sm:p-8 lg:p-10"
        >
          <div className="flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-xl">
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-sky">
                {isEn ? "Growth map" : "خارطة النمو"}
              </span>
              <h2 className="mt-3 font-display text-2xl font-semibold leading-tight text-primary-foreground sm:text-3xl">
                {isEn
                  ? "A clear path from priority to measurable launch"
                  : "مسار واضح من ترتيب الأولوية إلى إطلاق قابل للقياس"}
              </h2>
            </div>
            <ol className="grid flex-1 gap-3 sm:grid-cols-3 lg:max-w-2xl">
              {journeyMap.map((step) => (
                <li
                  key={step.no}
                  className="rounded-2xl border border-white/15 bg-white/[0.06] p-4"
                >
                  <span className="font-display text-xs font-black tabular-nums text-sky">
                    {step.no}
                  </span>
                  <span className="mt-2 block text-sm font-semibold text-primary-foreground">
                    {isEn ? step.en : step.ar}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </motion.div>
      </div>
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
