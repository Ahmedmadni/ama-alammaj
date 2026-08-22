import { useId } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * خلفية الهيرو: دوائر متحدة المركز تنبض بلطف، خطوط منحنية متدرّجة، ونقاط
 * مضيئة — تعبّر عن النمو والطموح. كلها SVG متجهي (لا صور نقطية) بألوان
 * الهوية عبر متغيّرات CSS، فتتبع أي تغيير في نظام الألوان. زخرفية بحتة
 * (aria-hidden) ولا تلتقط أحداث المؤشر حتى لا تحجب المحتوى.
 */
export function HeroBackground({ className }: { className?: string }) {
  const gid = useId().replace(/:/g, "");
  const dots = [
    { cx: 180, cy: 160, r: 5, d: 0 },
    { cx: 1040, cy: 520, r: 6, d: 0.8 },
    { cx: 720, cy: 120, r: 4, d: 1.6 },
    { cx: 320, cy: 620, r: 5, d: 2.2 },
    { cx: 980, cy: 220, r: 4, d: 1.1 },
  ];
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}
      aria-hidden
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1200 800"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={`${gid}-line`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="var(--secondary)" />
          </linearGradient>
          <radialGradient id={`${gid}-glow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--secondary)" stopOpacity="0.7" />
            <stop offset="100%" stopColor="var(--secondary)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* دوائر متحدة المركز تنبض ببطء */}
        <motion.g
          animate={{ scale: [1, 1.05, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          style={{ transformOrigin: "920px 240px" }}
        >
          <circle
            cx="920"
            cy="240"
            r="230"
            stroke="var(--secondary)"
            strokeWidth="1.5"
            opacity="0.4"
          />
          <circle
            cx="920"
            cy="240"
            r="160"
            stroke="var(--primary-foreground)"
            strokeWidth="1"
            opacity="0.28"
          />
          <circle
            cx="920"
            cy="240"
            r="95"
            stroke="var(--secondary)"
            strokeWidth="1"
            opacity="0.35"
          />
        </motion.g>

        {/* خطوط منحنية متدرّجة توحي بالحركة والصعود */}
        <path
          d="M-60 620 C 240 500, 500 660, 780 520 S 1160 580, 1320 460"
          stroke={`url(#${gid}-line)`}
          strokeWidth="2"
          opacity="0.22"
          fill="none"
        />
        <path
          d="M-60 700 C 300 580, 560 740, 820 600 S 1200 660, 1320 540"
          stroke="var(--secondary)"
          strokeWidth="1.5"
          opacity="0.16"
          fill="none"
        />

        {/* هالة ضوئية ناعمة */}
        <circle cx="200" cy="180" r="140" fill={`url(#${gid}-glow)`} opacity="0.5" />

        {/* نقاط مضيئة تخفت وتلمع بتوقيتات مختلفة */}
        {dots.map((p, i) => (
          <motion.circle
            key={i}
            cx={p.cx}
            cy={p.cy}
            r={p.r}
            fill="var(--secondary)"
            animate={{ opacity: [0.2, 0.9, 0.2], scale: [1, 1.4, 1] }}
            transition={{ duration: 3.2, delay: p.d, repeat: Infinity, ease: "easeInOut" }}
            style={{ transformOrigin: `${p.cx}px ${p.cy}px` }}
          />
        ))}
      </svg>
    </div>
  );
}
