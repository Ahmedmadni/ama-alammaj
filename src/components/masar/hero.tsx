import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, TrendingUp } from "lucide-react";
import heroWide from "@/assets/hero-wide.jpg";
import heroWideEn from "@/assets/hero-wide-en.jpg";
import { trustStrip } from "@/data/site";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { motionDistance, motionDuration, motionEase } from "@/lib/motion-tokens";
import { useScrollStoryEnabled } from "./stacked-sections";

const capabilities = [
  { ar: "استراتيجية واضحة", en: "Clear strategy" },
  { ar: "تنفيذ متكامل", en: "Integrated delivery" },
  { ar: "نمو قابل للقياس", en: "Measurable growth" },
] as const;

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
    <section ref={sectionRef} className="relative isolate min-h-[92svh] w-full overflow-hidden bg-mist px-4 pb-8 pt-28 sm:px-6 sm:pb-12 lg:pt-32">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-navy" aria-hidden />
      <div className="relative mx-auto grid min-h-[calc(92svh-10rem)] max-w-7xl overflow-hidden rounded-3xl border border-hairline bg-background shadow-lift lg:grid-cols-12">
        <motion.div
          style={storyEnabled ? { opacity: contentOpacity, y: contentY, scale: contentScale } : {}}
          className="flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:col-span-7 lg:px-16 lg:py-16 xl:px-20"
        >
          <div className="max-w-2xl">
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: motionEase }}
              className="mb-7 inline-flex items-center gap-3 rounded-full border border-hairline bg-mist px-4 py-2 text-xs font-bold text-navy"
            >
              <span className="relative flex h-2.5 w-2.5" aria-hidden>
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary opacity-50" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
              </span>
              {isEn ? "Your partner for sustainable growth" : "شريكك للنمو المستدام"}
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.1, ease: motionEase }}
              className="max-w-[16ch] font-display text-[clamp(2.35rem,5vw,4.5rem)] font-extrabold leading-[1.28] text-navy text-balance"
            >
              {isEn ? (
                <>
                  Build the foundation.
                  <br />
                  <span className="text-secondary">Accelerate growth.</span>
                </>
              ) : (
                <>
                  نبني الأساس.
                  <br />
                  <span className="text-secondary">ونُسرّع النمو.</span>
                </>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.36, ease: motionEase }}
              className="mt-6 max-w-[36rem] text-base leading-8 text-pretty text-muted-foreground sm:text-lg"
            >
              {isEn
                ? "Integrated business solutions that turn your vision into an organized, professional, and measurable growth journey."
                : "حلول أعمال متكاملة تحوّل رؤيتك إلى رحلة نمو منظمة، احترافية، وقابلة للقياس."}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.5, ease: motionEase }}
              className="mt-9 flex flex-wrap gap-3"
            >
              <Button asChild size="lg" className="h-12 rounded-lg px-7 text-sm shadow-lift">
                <a href="/request">
                  {isEn ? "Start your journey" : "ابدأ رحلتك"}
                  {isEn ? <ArrowRight aria-hidden /> : <ArrowLeft aria-hidden />}
                </a>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-lg border-secondary px-7 text-sm text-secondary shadow-none hover:bg-secondary hover:text-secondary-foreground">
                <a href="#solutions">{isEn ? "Explore solutions" : "استكشف الحلول"}</a>
              </Button>
            </motion.div>

            <div className="mt-11 grid grid-cols-1 gap-3 border-t border-hairline pt-7 sm:grid-cols-3">
              {capabilities.map((item, i) => (
                <motion.span
                  key={item.en}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.62 + i * 0.06 }}
                  className="flex items-center gap-2 text-xs font-semibold text-navy sm:text-sm"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-secondary" aria-hidden />
                  {isEn ? item.en : item.ar}
                </motion.span>
              ))}
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: motionDuration.hero, delay: 0.12, ease: motionEase }}
          className="relative min-h-[26rem] overflow-hidden bg-navy sm:min-h-[34rem] lg:col-span-5 lg:min-h-full"
        >
          <motion.img
            key={isEn ? "en" : "ar"}
            src={isEn ? heroWideEn : heroWide}
            alt={isEn ? "Saudi business leaders collaborating in a modern office" : "قادة أعمال سعوديون يتعاونون في مكتب حديث"}
            width={1920}
            height={1088}
            style={storyEnabled ? { y: mediaY } : {}}
            className={`img-editorial absolute inset-0 h-[calc(100%+1.5rem)] w-full object-cover opacity-90 ${isEn ? "object-[64%_center]" : "object-[36%_center]"}`}
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_30%,oklch(0.303_0.087_255.9/0.86)_100%)]" aria-hidden />
          <div className="absolute inset-x-6 bottom-6 rounded-xl border border-primary-foreground/20 bg-navy/85 p-5 text-primary-foreground shadow-lift backdrop-blur-md sm:inset-x-8 sm:bottom-8 sm:p-6">
            <div className="flex items-center gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary-foreground text-navy">
                <TrendingUp className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="text-xs font-semibold text-primary-foreground/65">{isEn ? "AMA approach" : "منهجية AMA"}</p>
                <p className="mt-1 text-sm font-bold leading-6 sm:text-base">{isEn ? "From a clear idea to measurable impact" : "من فكرة واضحة إلى أثر يمكن قياسه"}</p>
              </div>
            </div>
          </div>
          <span className="absolute start-6 top-6 font-display text-6xl font-extrabold text-primary-foreground/20 sm:start-8 sm:top-8" aria-hidden>01</span>
        </motion.div>
      </div>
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
