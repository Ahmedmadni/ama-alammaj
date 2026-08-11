import { testimonials } from "@/data/testimonials";
import { SectionHeader } from "./section";

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
}

/**
 * آراء العملاء — شريط أفقي متصل إلى ما لا نهاية بأسلوب تعليق اجتماعي مختصر
 * لا بطاقة كبيرة تقليدية. البيانات مؤقتة (isTemporary) إلى حين توفر شهادات
 * موثّقة، والإفصاح بذلك ظاهر في نص الفقرة التعريفية. الحركة CSS حقيقية
 * (marquee-track) فتتوقف فعليًا عند hover أو focus، وتُحترم تلقائيًا عند
 * تقليل الحركة.
 */
export function Testimonials() {
  const group = [...testimonials, ...testimonials];
  const items = [...group, ...group];

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="bg-mist py-20 lg:py-28"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="آراء العملاء"
          title="ثقة نبنيها في كل مرحلة من رحلة النمو"
          subtitle="نماذج توضيحية لتجارب عملاء في مراحل مختلفة، إلى حين توفر شهادات موثّقة."
          align="start"
        />
      </div>

      <div className="relative mt-12 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-y-0 start-0 z-10 w-10 bg-gradient-to-l from-transparent to-mist sm:w-24"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-y-0 end-0 z-10 w-10 bg-gradient-to-r from-transparent to-mist sm:w-24"
          aria-hidden
        />

        <ul
          className="marquee-track flex w-max list-none gap-4 px-4 sm:gap-5 sm:px-6"
          style={{ animationDuration: "55s" }}
        >
          {items.map((t, i) => {
            const duplicate = i >= group.length;
            return (
              <li
                key={`${t.id}-${i}`}
                aria-hidden={duplicate}
                tabIndex={duplicate ? -1 : 0}
                className="w-[19rem] shrink-0 rounded-2xl border border-hairline/80 bg-background p-5 shadow-soft outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-primary sm:w-[21rem] sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky text-xs font-bold text-primary"
                    aria-hidden
                  >
                    {initials(t.clientName)}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-bold text-navy">{t.clientName}</span>
                    <span className="truncate text-xs text-muted-foreground">{t.clientRole}</span>
                  </span>
                </div>

                <p className="mt-4 text-sm font-normal leading-relaxed text-navy/80">
                  {`"${t.quote}"`}
                </p>

                <div className="mt-4 flex items-center gap-1.5 border-t border-hairline/60 pt-3 text-xs font-semibold text-primary">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    aria-hidden
                  >
                    <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {t.service}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
