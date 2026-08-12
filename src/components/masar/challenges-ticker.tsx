import { challenges } from "@/data/site";

/**
 * أقل عدد بطاقات في المجموعة الواحدة. الشرط أن تكون المجموعة أعرض من الشاشة
 * وإلا ظهر فراغ عند نهاية الدورة. يُحسب التكرار من عدد التحديات الفعلي حتى
 * يبقى الشريط سليمًا لو تغيّرت القائمة لاحقًا.
 */
const MIN_PER_GROUP = 18;

/**
 * شريط تحديات متصل إلى ما لا نهاية: المسار يحوي مجموعتين متطابقتين تمامًا،
 * والحركة تنتقل بمقدار مجموعة واحدة بالضبط (انظر marquee-track في styles.css)
 * فلا يظهر فراغ ولا قفزة عند بداية الدورة التالية. الحركة CSS خالصة، فتتوقف
 * فعليًا عند hover/focus وتُحترم إعدادات تقليل الحركة تلقائيًا.
 */
export function ChallengesTicker() {
  const repeats = Math.max(2, Math.ceil(MIN_PER_GROUP / Math.max(1, challenges.length)));
  const group = Array.from({ length: repeats }, () => challenges).flat();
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
          className="marquee-track list-none"
          style={{ "--marquee-gap": "0.75rem", "--marquee-duration": "38s" } as React.CSSProperties}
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
