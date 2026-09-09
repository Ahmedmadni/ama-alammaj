import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { ArrowLeft, ArrowRight, TrendingUp } from "lucide-react";
import heroWide from "@/assets/hero-wide.jpg";
import heroWideEn from "@/assets/hero-wide-en.jpg";
import { trustStrip } from "@/data/site";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/i18n";
import { motionDistance, motionDuration, motionEase } from "@/lib/motion-tokens";
import { useScrollStoryEnabled } from "./stacked-sections";

/**
 * فيديو الهيرو النهائي — ملف Illustration / motion design داخل public/media.
 * الصورة الحالية تبقى poster/fallback، وتظهر تلقائيًا عند تفعيل تقليل الحركة.
 */
const HERO_VIDEO_SRC = "/media/ama-hero-digital-solutions.mp4";

/** تفضيل النظام لتقليل الحركة — عندها نعرض الصورة الثابتة بدل الفيديو. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, []);
  return reduced;
}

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
  const reducedMotion = usePrefersReducedMotion();
  const poster = isEn ? heroWideEn : heroWide;
  const showVideo = !reducedMotion;

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const contentOpacity = useTransform(scrollYProgress, [0, 0.65, 1], [1, 1, 0.7]);
  const contentY = useTransform(scrollYProgress, [0, 0.65, 1], [0, 0, motionDistance.heroExit]);
  const contentScale = useTransform(scrollYProgress, [0, 0.65, 1], [1, 1, 0.99]);
  const mediaY = useTransform(scrollYProgress, [0, 1], [0, 18]);

  const mediaClassName =
    "img-editorial absolute inset-y-0 left-0 h-[calc(100%+1.5rem)] w-[116%] max-w-none object-cover object-left sm:w-[114%] lg:w-[112%] xl:w-[110%]";

  return (
    <section ref={sectionRef} className="relative isolate min-h-svh w-full overflow-hidden bg-navy">
      {/* بداية الفيديو ثابتة من اليسار مع تكبير بسيط لقص جزء إضافي من الطرف الأيمن المعيب. */}
      <motion.div
        initial={{ opacity: 0, scale: 1.02 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: motionDuration.hero, delay: 0.12, ease: motionEase }}
        className="absolute inset-0 overflow-hidden"
      >
        {showVideo ? (
          <motion.video
            key="hero-video"
            src={HERO_VIDEO_SRC}
            poster={poster}
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden
            style={storyEnabled ? { y: mediaY } : {}}
            className={mediaClassName}
          />
        ) : (
          <motion.img
            key={isEn ? "en" : "ar"}
            src={poster}
            alt={
              isEn
                ? "Digital business solutions illustration"
                : "رسم توضيحي لحلول الأعمال الرقمية"
            }
            width={1920}
            height={1088}
            style={storyEnabled ? { y: mediaY } : {}}
            className={mediaClassName}
          />
        )}

        {/* نحافظ على الجهة اليسرى مشرقة قدر الإمكان؛ التعتيم العام خفيف جدًا. */}
        <div className="absolute inset-0 bg-navy/5" aria-hidden />
        <div
          className="absolute inset-0 bg-gradient-to-t from-navy/50 via-transparent to-navy/10"
          aria-hidden
        />

        {/*
         * قناع ثابت وقوي على يمين الفيديو في العربية والإنجليزية.
         * يبدأ كحجب شبه كامل على الطرف الأيمن ثم يتدرج حتى قرب منتصف الشاشة،
         * بينما لا نضع ماسك أفقي إضافي فوق الجهة اليسرى السليمة.
         */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-[62%] bg-gradient-to-l from-navy via-navy/95 to-transparent sm:w-[60%] lg:w-[58%] xl:w-[56%]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-[30%] bg-navy sm:w-[28%] lg:w-[26%] xl:w-[24%]"
          aria-hidden
        />
      </motion.div>

      {/* محتوى الهيرو بعرض الشاشة حتى يبدأ العربي من الحافة اليمنى مع padding الصفحة فقط. */}
      <div className="relative z-10 flex min-h-svh w-full items-center px-4 pb-12 pt-28 sm:px-6 sm:pb-16 sm:pt-32 lg:px-8 lg:pb-20 lg:pt-36 xl:px-10">
        <motion.div
          dir={isEn ? "ltr" : "rtl"}
          lang={isEn ? "en" : "ar"}
          style={storyEnabled ? { opacity: contentOpacity, y: contentY, scale: contentScale } : {}}
          className={`flex w-full flex-col justify-center sm:max-w-[42rem] lg:w-[58%] lg:max-w-[52rem] ${
            isEn ? "mr-auto text-left" : "ml-auto text-right"
          }`}
        >
          <motion.span
            dir={isEn ? "ltr" : "rtl"}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: motionEase }}
            className={`mb-6 inline-flex w-fit items-center gap-3 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white backdrop-blur-sm ${
              isEn ? "mr-auto text-left" : "ml-auto flex-row-reverse text-right"
            }`}
          >
            <span className="relative flex h-2.5 w-2.5" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/60 opacity-50" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
            </span>
            {isEn ? "Your partner for sustainable growth" : "شريكك للنمو المستدام"}
          </motion.span>

          <motion.h1
            dir={isEn ? "ltr" : "rtl"}
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.1, ease: motionEase }}
            className={`w-full max-w-[16ch] font-display text-[clamp(2.5rem,5.5vw,5rem)] font-extrabold leading-[1.28] text-white text-balance text-shadow-hero ${
              isEn ? "mr-auto text-left" : "ml-auto text-right"
            }`}
          >
            {isEn ? (
              <>
                Build the foundation.
                <br />
                <span className="text-sky">Accelerate growth.</span>
              </>
            ) : (
              <>
                نبني الأساس.
                <br />
                <span className="text-sky">ونُسرّع النمو.</span>
              </>
            )}
          </motion.h1>

          <motion.p
            dir={isEn ? "ltr" : "rtl"}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.36, ease: motionEase }}
            className={`mt-6 w-full max-w-[36rem] text-base leading-8 text-pretty text-white/85 sm:text-lg ${
              isEn ? "mr-auto text-left" : "ml-auto text-right"
            }`}
          >
            {isEn
              ? "Integrated business solutions that turn your vision into an organized, professional, and measurable growth journey."
              : "حلول أعمال متكاملة تحوّل رؤيتك إلى رحلة نمو منظمة، احترافية، وقابلة للقياس."}
          </motion.p>

          <motion.div
            dir={isEn ? "ltr" : "rtl"}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.5, ease: motionEase }}
            className={`mt-9 flex w-full max-w-[36rem] flex-wrap gap-3 ${
              isEn ? "mr-auto justify-start" : "ml-auto justify-start"
            }`}
          >
            <Button
              asChild
              size="lg"
              className="h-12 rounded-lg bg-white px-7 text-sm font-bold text-navy shadow-lift hover:bg-white/90"
            >
              <a href="/request" dir={isEn ? "ltr" : "rtl"}>
                {isEn ? "Start your journey" : "ابدأ رحلتك"}
                {isEn ? <ArrowRight aria-hidden /> : <ArrowLeft aria-hidden />}
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-12 rounded-lg border-white/40 bg-white/10 px-7 text-sm text-white shadow-none backdrop-blur-sm hover:bg-white/15 hover:text-white"
            >
              <a href="#solutions" dir={isEn ? "ltr" : "rtl"}>
                {isEn ? "Explore solutions" : "استكشف الحلول"}
              </a>
            </Button>
          </motion.div>

          <div
            dir={isEn ? "ltr" : "rtl"}
            className={`mt-11 flex w-full max-w-2xl flex-col gap-3 border-t border-white/15 pt-7 sm:flex-row ${
              isEn ? "mr-auto justify-start text-left" : "ml-auto justify-start text-right"
            }`}
          >
            {capabilities.map((item, i) => (
              <motion.span
                dir={isEn ? "ltr" : "rtl"}
                key={item.en}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.62 + i * 0.06 }}
                className={`flex items-center gap-2 text-xs font-semibold text-white/90 sm:text-sm ${
                  isEn ? "mr-auto flex-row justify-start" : "ml-auto flex-row justify-start text-right"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-sky" aria-hidden />
                {isEn ? item.en : item.ar}
              </motion.span>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Scroll hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1, duration: 0.6 }}
        className="absolute inset-x-0 bottom-6 z-10 flex justify-center"
      >
        <span
          className="flex h-10 w-6 items-start justify-center rounded-full border border-white/30 p-1.5"
          aria-hidden
        >
          <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-white/80" />
        </span>
      </motion.div>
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