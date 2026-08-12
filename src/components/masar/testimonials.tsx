import { testimonials as fallbackTestimonials, type Testimonial } from "@/data/testimonials";
import { SectionHeader } from "./section";

/**
 * أقل عدد بطاقات في المجموعة الواحدة. الشرط الأساسي للشريط اللانهائي أن تكون
 * المجموعة أعرض من الشاشة، وإلا ظهر فراغ. بما أن عدد الآراء صار يُدار من لوحة
 * التحكم (وقد يفعّل المشرف رأيين فقط)، نحسب التكرار ديناميكيًا بدل رقم ثابت.
 * ٨ بطاقات × ~٣٥٢px ≈ ٢٨٠٠px تغطي الشاشات العريضة.
 */
const MIN_PER_GROUP = 8;

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
}

/**
 * آراء العملاء — شريط أفقي متصل بأسلوب تعليق اجتماعي مختصر لا بطاقة كبيرة.
 * البيانات مؤقتة (isTemporary في src/data/testimonials.ts) ويُصرَّح بذلك
 * نصًا للزائر، فلا تظهر كشهادات موثّقة: بلا تقييمات نجوم ولا شعارات شركات
 * ولا أرقام نجاح ولا شارات توثيق. الحركة CSS خالصة عبر marquee-track،
 * فتتوقف عند hover/focus وتُحترم إعدادات تقليل الحركة.
 */
export function Testimonials({ items: source }: { items?: Testimonial[] }) {
  const list = source && source.length > 0 ? source : fallbackTestimonials;
  const repeats = Math.max(2, Math.ceil(MIN_PER_GROUP / Math.max(1, list.length)));
  const group = Array.from({ length: repeats }, () => list).flat();
  const items = [...group, ...group];
  // الإفصاح يظهر فقط ما دام هناك رأي واحد على الأقل ما زال نموذجًا توضيحيًا.
  const hasTemporary = list.some((t) => t.isTemporary);

  if (list.length === 0) return null;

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
          align="start"
        />
        {hasTemporary && (
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-hairline bg-background/70 px-3.5 py-1.5 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-navy/25" aria-hidden />
            نماذج توضيحية مؤقتة إلى حين توفر شهادات موثّقة
          </p>
        )}
      </div>

      <div className="relative mt-10 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-y-0 start-0 z-10 w-10 bg-gradient-to-l from-transparent to-mist sm:w-24"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-y-0 end-0 z-10 w-10 bg-gradient-to-r from-transparent to-mist sm:w-24"
          aria-hidden
        />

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
                className="w-[19rem] rounded-2xl border border-hairline/80 bg-background p-5 outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-[21rem] sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sky text-xs font-bold text-primary"
                    aria-hidden
                  >
                    {initials(t.clientName)}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold text-navy">{t.clientName}</span>
                    <span className="truncate text-xs text-muted-foreground">{t.clientRole}</span>
                  </span>
                </div>

                <p className="mt-4 text-sm font-normal leading-relaxed text-navy/80">
                  {`"${t.quote}"`}
                </p>

                <div className="mt-4 border-t border-hairline/60 pt-3 text-xs font-medium text-primary">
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
