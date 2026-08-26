import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { motionDistance, motionDuration, motionEase } from "@/lib/motion-tokens";
import { useLanguage } from "@/lib/i18n";

export function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = "center",
  tone = "light",
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "start";
  tone?: "light" | "dark";
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        align === "center" ? "items-center text-center" : "items-start text-start",
        action && "md:flex-row md:items-end md:justify-between md:text-start",
      )}
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: motionDuration.reveal, ease: motionEase }}
        className={cn("max-w-[44rem]", align === "center" && !action && "mx-auto")}
      >
        {eyebrow && (
          <span
            className={cn(
              "mb-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]",
              tone === "dark" ? "text-primary-foreground/70" : "text-primary",
            )}
          >
            <span
              className={cn(
                "h-px w-6",
                tone === "dark" ? "bg-primary-foreground/50" : "bg-primary",
              )}
              aria-hidden
            />
            {eyebrow}
          </span>
        )}
        <h2
          className={cn(
            "font-display text-[clamp(1.65rem,3.2vw,2.35rem)] font-semibold leading-[1.28] tracking-[-0.025em] text-balance",
            tone === "dark" ? "text-primary-foreground" : "text-navy",
          )}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={cn(
              "mt-4 max-w-[42rem] text-[0.95rem] leading-[1.9] text-pretty sm:text-base lg:text-[1.0625rem]",
              tone === "dark" ? "text-primary-foreground/75" : "text-muted-foreground",
            )}
          >
            {subtitle}
          </p>
        )}
      </motion.div>
      {action}
    </div>
  );
}

export function CarouselArrows({
  onPrev,
  onNext,
  atStart,
  atEnd,
  className,
}: {
  onPrev: () => void;
  onNext: () => void;
  atStart: boolean;
  atEnd: boolean;
  className?: string;
}) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const base =
    "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-hairline bg-background text-navy shadow-soft transition-all hover:border-primary hover:text-primary disabled:opacity-35 disabled:hover:border-hairline disabled:hover:text-navy";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <button
        type="button"
        onClick={onNext}
        disabled={atEnd}
        aria-label={isEn ? "Next" : "التالي"}
        className={base}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button
        type="button"
        onClick={onPrev}
        disabled={atStart}
        aria-label={isEn ? "Previous" : "السابق"}
        className={base}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: motionDistance.reveal }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: motionDuration.reveal, delay, ease: motionEase }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
