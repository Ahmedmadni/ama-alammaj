import { useRef } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import { motionDuration, motionEase, useReducedMotionSafe } from "@/lib/motion-tokens";

/**
 * فاصل أنيق بين الأقسام: خطّان رفيعان بلون الحدود يلتقيان عند علامة هندسية
 * مركزية (حلقة + نقطة بلون الهوية). يظهر بتلاشٍ لطيف عند دخوله الشاشة.
 * زخرفي بحت (aria-hidden).
 */
export function SectionDivider({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotionSafe();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 90%", "end 45%"],
  });
  const lineProgress = useTransform(scrollYProgress, [0.05, 0.72], [0, 1]);
  const markScale = useTransform(scrollYProgress, [0.55, 0.85], [0.7, 1]);
  const markOpacity = useTransform(scrollYProgress, [0.45, 0.78], [0, 1]);

  return (
    <motion.div
      ref={ref}
      className={cn("flex items-center justify-center py-4", className)}
      initial={reduceMotion ? false : { opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: reduceMotion ? 0 : motionDuration.reveal, ease: motionEase }}
      aria-hidden
    >
      <svg width="260" height="24" viewBox="0 0 260 24" fill="none" className="max-w-full">
        <motion.line
          x1="104"
          y1="12"
          x2="4"
          y2="12"
          stroke="var(--hairline)"
          strokeWidth="1"
          style={reduceMotion ? { pathLength: 1 } : { pathLength: lineProgress }}
        />
        <motion.line
          x1="156"
          y1="12"
          x2="256"
          y2="12"
          stroke="var(--hairline)"
          strokeWidth="1"
          style={reduceMotion ? { pathLength: 1 } : { pathLength: lineProgress }}
        />
        <motion.g
          style={
            reduceMotion
              ? { opacity: 1, scale: 1, transformOrigin: "130px 12px" }
              : { opacity: markOpacity, scale: markScale, transformOrigin: "130px 12px" }
          }
        >
          <circle cx="130" cy="12" r="7" fill="none" stroke="var(--primary)" strokeWidth="1.5" />
          <circle cx="130" cy="12" r="2.5" fill="var(--secondary)" />
        </motion.g>
        <circle cx="104" cy="12" r="1.5" fill="var(--hairline)" />
        <circle cx="156" cy="12" r="1.5" fill="var(--hairline)" />
      </svg>
    </motion.div>
  );
}
