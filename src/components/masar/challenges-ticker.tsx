import { motion } from "motion/react";
import { challenges } from "@/data/site";

/** شريط تحديات مصغّر: يذكر المشكلة بسرعة ثم ينتقل للحل. */
export function ChallengesTicker() {
  const items = [...challenges, ...challenges];
  return (
    <section className="border-y border-hairline bg-mist py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-center text-sm font-semibold text-navy sm:text-base">
          هل تواجه أحد هذه التحديات؟
        </p>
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
        <motion.div
          className="flex w-max gap-3 group-hover:[animation-play-state:paused]"
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 34, repeat: Infinity, ease: "linear" }}
          whileHover={{ transition: { duration: 0 } }}
        >
          {items.map((t, i) => (
            <span
              key={`${t}-${i}`}
              className="whitespace-nowrap rounded-full border border-hairline bg-background px-4 py-2 text-xs font-medium text-navy/80 shadow-soft sm:text-sm"
            >
              {t}
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
