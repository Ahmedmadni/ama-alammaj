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

      <div className="relative mx-auto flex min-h-[92vh] max-w-7xl flex-col justify-center px-4 pt-32 pb-16 sm:px-6 lg:pt-40 lg:pb-24">
        <motion.div
          style={storyEnabled ? { opacity: contentOpacity, y: contentY, scale: contentScale } : {}}
          className="max-w-2xl"
        >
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
        </motion.div>
      </div>
    </section>
  );
}

export function TrustStrip() {
  return (
    <section className="border-y border-hairline bg-mist">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden px-4 sm:px-6 lg:grid-cols-4">
        {trustStrip.map((item, i) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
            className="flex flex-col gap-1 px-2 py-6 text-center lg:px-6 lg:text-start"
          >
            <span className="text-sm font-bold text-navy">{item.title}</span>
            <span className="text-xs leading-relaxed text-muted-foreground">{item.desc}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
