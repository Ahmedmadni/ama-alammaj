import { motion } from "motion/react";
import { cn } from "@/lib/utils";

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
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={cn("max-w-2xl", align === "center" && !action && "mx-auto")}
      >
        {eyebrow && (
          <span
            className={cn(
              "mb-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold",
              tone === "dark"
                ? "bg-primary-foreground/10 text-primary-foreground"
                : "bg-sky text-primary",
            )}
          >
            {eyebrow}
          </span>
        )}
        <h2
          className={cn(
            "text-2xl font-bold tracking-tight sm:text-3xl lg:text-[2.5rem] lg:leading-[1.2]",
            tone === "dark" ? "text-primary-foreground" : "text-navy",
          )}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={cn(
              "mt-3 text-base leading-relaxed",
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
  const base =
    "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-hairline bg-background text-navy shadow-soft transition-all hover:border-primary hover:text-primary disabled:opacity-35 disabled:hover:border-hairline disabled:hover:text-navy";
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <button type="button" onClick={onNext} disabled={atEnd} aria-label="التالي" className={base}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button type="button" onClick={onPrev} disabled={atStart} aria-label="السابق" className={base}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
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
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
