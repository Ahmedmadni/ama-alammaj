import { challenges } from "@/data/site";

/**
 * شريط تحديات متصل إلى ما لا نهاية: نُكرر المجموعة أربع مرات ونحرّك المسار
 * بمقدار 50% فقط لتبقى الحركة سلسة بلا فراغ أو قفزة. الحركة CSS حقيقية
 * (marquee-track) لا Framer Motion، حتى يعمل الإيقاف عند hover فعليًا
 * ويُحترم تقليل الحركة تلقائيًا دون أي منطق جافاسكربت إضافي.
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
      <div className="relative mt-5 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-y-0 start-0 z-10 w-16 bg-gradient-to-l from-transparent to-mist"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-y-0 end-0 z-10 w-16 bg-gradient-to-r from-transparent to-mist"
          aria-hidden
        />
        <ul
          className="marquee-track flex w-max list-none gap-3"
          style={{ animationDuration: "34s" }}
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
        </ul>
      </div>
    </section>
  );
}
