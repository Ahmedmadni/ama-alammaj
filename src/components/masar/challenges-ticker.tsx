import { motion } from "motion/react";
import { challenges } from "@/data/site";

/**
 * شريط تحديات متصل إلى ما لا نهاية: نُكرر المجموعة أربع مرات
 * ونحرّك المسار بمقدار 50% فقط لتبقى الحركة سلسة بلا فراغ أو قفزة.
 */
export function ChallengesTicker() {
  const group = [...challenges, ...challenges];
  const items = [...group, ...group];
  return (
    <section aria-label="تحديات شائعة" className="border-y border-hairline bg-mist py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="text-center text-sm font-semibold text-navy sm:text-base">
          هل تواجه أحد هذه التحديات؟
        </h2>
      </div>
      <div className="group relative mt-5 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-y-0 start-0 z-10 w-16 bg-gradient-to-l from-transparent to-mist"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-y-0 end-0 z-10 w-16 bg-gradient-to-r from-transparent to-mist"
          aria-hidden
        />
        <motion.ul
          className="flex w-max list-none gap-3 group-hover:[animation-play-state:paused]"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 28, repeat: Infinity, ease: "linear", repeatType: "loop" }}
        >
          {items.map((t, i) => (
            <li
              key={`${t}-${i}`}
              aria-hidden={i >= group.length}
              className="whitespace-nowrap rounded-full border border-hairline bg-background px-4 py-2 text-xs font-medium text-navy/80 shadow-soft sm:text-sm"
            >
              {t}
            </li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
