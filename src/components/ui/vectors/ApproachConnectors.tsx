import { useId } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * خط زمني متّجه يربط مراحل "نهجنا": خط أفقي متدرّج يُرسَم تدريجيًا عند
 * دخوله الشاشة، مع عقد دائرية موزّعة على طوله. زخرفي (aria-hidden) ويوضع
 * فوق شبكة المراحل عبر تموضع مطلق من الحاوية الأب.
 */
export function ApproachConnectors({
  nodes = 5,
  className,
}: {
  nodes?: number;
  className?: string;
}) {
  const gid = useId().replace(/:/g, "");
  // العقد توضع في مراكز الأعمدة ((i+0.5)/n) لتحاذي نقاط المراحل في شبكة
  // متساوية الأعمدة، بدل توزيعها على الطرفين.
  const center = (i: number) => ((i + 0.5) / nodes) * 1000;
  return (
    <div
      className={cn("pointer-events-none absolute inset-x-0 top-6 -z-[1]", className)}
      aria-hidden
    >
      <svg width="100%" height="16" viewBox="0 0 1000 16" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id={`${gid}-line`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--secondary)" stopOpacity="0" />
            <stop offset="50%" stopColor="var(--secondary)" stopOpacity="0.6" />
            <stop offset="100%" stopColor="var(--secondary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.line
          x1={center(0)}
          y1="8"
          x2={center(nodes - 1)}
          y2="8"
          stroke={`url(#${gid}-line)`}
          strokeWidth="2"
          initial={{ pathLength: 0, opacity: 0 }}
          whileInView={{ pathLength: 1, opacity: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 1.1, ease: "easeInOut" }}
        />
        {Array.from({ length: nodes }, (_, i) => (
          <motion.circle
            key={i}
            cx={center(i)}
            cy="8"
            r="3"
            fill="var(--secondary)"
            initial={{ opacity: 0, scale: 0 }}
            whileInView={{ opacity: 0.7, scale: 1 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.3, delay: 0.4 + i * 0.12 }}
            style={{ transformOrigin: `${center(i)}px 8px` }}
          />
        ))}
      </svg>
    </div>
  );
}
