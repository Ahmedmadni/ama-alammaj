import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * مجموعة أشكال هندسية مجرّدة (مثلث، دائرة، مربع مائل، خطوط متقاطعة) تطفو
 * بلطف — تُستخدم كزخرفة جانبية في مختلف الأقسام. تقبل tone للتحكم في
 * التباين على الخلفيات الفاتحة أو الداكنة. زخرفية بحتة (aria-hidden).
 */
export function GeometricShapes({
  tone = "light",
  className,
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const stroke = tone === "dark" ? "var(--primary-foreground)" : "var(--primary)";
  const accent = "var(--secondary)";
  return (
    <div className={cn("pointer-events-none absolute -z-10", className)} aria-hidden>
      <motion.svg
        width="100%"
        height="100%"
        viewBox="0 0 300 300"
        fill="none"
        className="h-full w-full opacity-[0.12]"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      >
        <circle cx="220" cy="80" r="60" stroke={accent} strokeWidth="2" />
        <rect
          x="40"
          y="150"
          width="90"
          height="90"
          rx="10"
          stroke={stroke}
          strokeWidth="2"
          transform="rotate(-12 85 195)"
        />
        <path d="M150 40L200 130H100L150 40z" stroke={stroke} strokeWidth="2" />
        <path d="M20 60H120M60 20V120" stroke={accent} strokeWidth="1.5" opacity="0.7" />
        <circle cx="250" cy="230" r="6" fill={accent} />
        <circle cx="60" cy="60" r="4" fill={stroke} />
      </motion.svg>
    </div>
  );
}
