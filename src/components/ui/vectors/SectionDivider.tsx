import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * فاصل أنيق بين الأقسام: خطّان رفيعان بلون الحدود يلتقيان عند علامة هندسية
 * مركزية (حلقة + نقطة بلون الهوية). يظهر بتلاشٍ لطيف عند دخوله الشاشة.
 * زخرفي بحت (aria-hidden).
 */
export function SectionDivider({ className }: { className?: string }) {
  return (
    <motion.div
      className={cn("flex items-center justify-center py-4", className)}
      initial={{ opacity: 0, scale: 0.92 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      aria-hidden
    >
      <svg width="260" height="24" viewBox="0 0 260 24" fill="none" className="max-w-full">
        <line x1="4" y1="12" x2="104" y2="12" stroke="var(--hairline)" strokeWidth="1" />
        <line x1="156" y1="12" x2="256" y2="12" stroke="var(--hairline)" strokeWidth="1" />
        <circle cx="130" cy="12" r="7" fill="none" stroke="var(--primary)" strokeWidth="1.5" />
        <circle cx="130" cy="12" r="2.5" fill="var(--secondary)" />
        <circle cx="104" cy="12" r="1.5" fill="var(--hairline)" />
        <circle cx="156" cy="12" r="1.5" fill="var(--hairline)" />
      </svg>
    </motion.div>
  );
}
