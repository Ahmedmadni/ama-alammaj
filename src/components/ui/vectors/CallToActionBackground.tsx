import { useId } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * خلفية قسم طلب الخدمة (CTA): شبكة عقد مترابطة توحي بتكامل الحلول، مع خطوط
 * متدرّجة ونقاط تنبض. مصمّمة للخلفيات الداكنة (navy) بخطوط فاتحة. SVG
 * متّجهة بالكامل وزخرفية بحتة (aria-hidden).
 */
export function CallToActionBackground({ className }: { className?: string }) {
  const gid = useId().replace(/:/g, "");
  const nodes = [
    { x: 120, y: 80 },
    { x: 300, y: 150 },
    { x: 480, y: 70 },
    { x: 250, y: 250 },
    { x: 470, y: 240 },
    { x: 60, y: 200 },
  ];
  const links: [number, number][] = [
    [0, 1],
    [1, 2],
    [1, 3],
    [3, 4],
    [0, 5],
    [3, 5],
    [2, 4],
  ];
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}
      aria-hidden
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 560 320"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-[0.5]"
      >
        <defs>
          <linearGradient id={`${gid}-link`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--secondary)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--primary-foreground)" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {links.map(([a, b], i) => {
          const from = nodes[a];
          const to = nodes[b];
          if (!from || !to) return null;
          return (
            <line
              key={i}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={`url(#${gid}-link)`}
              strokeWidth="1.2"
            />
          );
        })}

        {nodes.map((n, i) => (
          <motion.circle
            key={i}
            cx={n.x}
            cy={n.y}
            r={i % 2 === 0 ? 5 : 3.5}
            fill="var(--secondary)"
            animate={{ opacity: [0.35, 0.9, 0.35] }}
            transition={{ duration: 3, delay: i * 0.4, repeat: Infinity, ease: "easeInOut" }}
          />
        ))}
      </svg>
    </div>
  );
}
