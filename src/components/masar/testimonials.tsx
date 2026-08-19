import { testimonials as fallbackTestimonials, type Testimonial } from "@/data/testimonials";
import { PersonAvatar } from "./person-avatar";
import { SectionHeader } from "./section";

/**
 * أقل عدد بطاقات في المجموعة الواحدة. الشرط الأساسي للشريط اللانهائي أن تكون
 * المجموعة أعرض من الشاشة، وإلا ظهر فراغ. بما أن عدد الآراء صار يُدار من لوحة
 * التحكم (وقد يفعّل المشرف رأيين فقط)، نحسب التكرار ديناميكيًا بدل رقم ثابت.
 * ٨ بطاقات × ~٣٥٢px ≈ ٢٨٠٠px تغطي الشاشات العريضة.
 */
const MIN_PER_GROUP = 8;

/**
 * آراء العملاء — شريط أفقي متصل بأسلوب تعليق اجتماعي مختصر. الحركة CSS خالصة
 * عبر marquee-track، فتتوقف عند hover/focus وتُحترم إعدادات تقليل الحركة.
 * زخرفة الخلفية (دوائر هندسية خفيفة + علامة اقتباس كبيرة) بصرية بحتة
 * (aria-hidden) لا تُضيف ضجيجًا لقارئات الشاشة.
 */
export function Testimonials({ items: source }: { items?: Testimonial[] }) {
  const list = source && source.length > 0 ? source : fallbackTestimonials;
  const repeats = Math.max(2, Math.ceil(MIN_PER_GROUP / Math.max(1, list.length)));
  const group = Array.from({ length: repeats }, () => list).flat();
  const items = [...group, ...group];

  if (list.length === 0) return null;

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="relative isolate overflow-hidden bg-gradient-to-b from-mist to-background py-20 lg:py-28"
    >
      {/* فيكتورات هندسية خلفية — دوائر متحدة المركز بحواف زرقاء خفيفة */}
      <svg
        className="pointer-events-none absolute -left-24 -top-24 -z-10 h-[28rem] w-[28rem] opacity-[0.07]"
        viewBox="0 0 400 400"
        fill="none"
        aria-hidden
      >
        <circle cx="200" cy="200" r="180" stroke="var(--primary)" strokeWidth="2" />
        <circle cx="200" cy="200" r="130" stroke="var(--secondary)" strokeWidth="2" />
        <circle cx="200" cy="200" r="80" stroke="var(--primary)" strokeWidth="2" />
      </svg>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        {/* علامة اقتباس كبيرة كعنصر زخرفي خلف العنوان */}
        <span
          className="pointer-events-none absolute -top-10 right-0 -z-10 select-none font-display text-[9rem] leading-none text-primary/10 sm:text-[12rem]"
          aria-hidden
        >
          &rdquo;
        </span>
        <SectionHeader
          eyebrow="آراء العملاء"
          title="ثقة نبنيها في كل مرحلة من رحلة النمو"
          align="start"
        />
      </div>

      <div className="relative mt-10 overflow-hidden">
        <ul
          className="marquee-track list-none"
          style={{ "--marquee-gap": "1rem", "--marquee-duration": "60s" } as React.CSSProperties}
        >
          {items.map((t, i) => {
            const duplicate = i >= group.length;
            return (
              <li
                key={`${t.id}-${i}`}
                aria-hidden={duplicate}
                tabIndex={duplicate ? -1 : 0}
                className="relative w-[19rem] overflow-hidden rounded-2xl border border-hairline/80 bg-gradient-to-br from-background to-sky/40 p-5 shadow-soft outline-none transition-shadow hover:shadow-lift focus-visible:ring-2 focus-visible:ring-primary sm:w-[21rem] sm:p-6"
              >
                {/* علامة اقتباس زخرفية داخل كل بطاقة */}
                <span
                  className="pointer-events-none absolute -top-2 left-3 select-none font-display text-6xl leading-none text-primary/10"
                  aria-hidden
                >
                  &rdquo;
                </span>
                <div className="relative flex items-center gap-3">
                  <PersonAvatar avatarUrl={t.avatarUrl} gender={t.gender} name={t.clientName} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold text-primary">
                      {t.clientName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{t.clientRole}</span>
                  </span>
                </div>

                <p className="relative mt-4 text-sm font-normal leading-relaxed text-navy/80">
                  {`"${t.quote}"`}
                </p>

                <div className="relative mt-4 border-t border-hairline/60 pt-3 text-xs font-medium text-primary">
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
