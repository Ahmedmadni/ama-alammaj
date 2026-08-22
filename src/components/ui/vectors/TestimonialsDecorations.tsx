import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * زخارف قسم آراء العملاء: علامة اقتباس كبيرة كعنصر بصري، ودوائر متحدة
 * المركز بحواف زرقاء خفيفة في الخلفية. كلها SVG متّجهة بشفافية عالية حتى
 * لا تنافس النصوص. زخرفية بحتة (aria-hidden).
 */
export function TestimonialsDecorations({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}
      aria-hidden
    >
      {/* دوائر متحدة المركز أعلى اليسار */}
      <motion.svg
        className="absolute -left-24 -top-24 h-[28rem] w-[28rem] opacity-[0.07]"
        viewBox="0 0 400 400"
        fill="none"
        animate={{ rotate: [0, 8, 0] }}
        transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
      >
        <circle cx="200" cy="200" r="180" stroke="var(--primary)" strokeWidth="2" />
        <circle cx="200" cy="200" r="130" stroke="var(--secondary)" strokeWidth="2" />
        <circle cx="200" cy="200" r="80" stroke="var(--primary)" strokeWidth="2" />
      </motion.svg>

      {/* علامة اقتباس مزدوجة كبيرة كعنصر زخرفي */}
      <svg
        className="absolute right-4 top-6 h-40 w-40 text-primary/10 sm:h-52 sm:w-52"
        viewBox="0 0 100 100"
        fill="currentColor"
      >
        <path d="M20 62c0-14 7-24 20-30l3 6c-8 4-12 9-12 15h9v21H20V62zm35 0c0-14 7-24 20-30l3 6c-8 4-12 9-12 15h9v21H55V62z" />
      </svg>
    </div>
  );
}
