import { useEffect, useState } from "react";
import { testimonials as fallbackTestimonials, type Testimonial } from "@/data/testimonials";
import { PersonAvatar } from "./person-avatar";
import { CarouselArrows, SectionHeader } from "./section";
import { TestimonialsDecorations } from "@/components/ui/vectors";
import { useHorizontalCarousel } from "@/hooks/use-horizontal-carousel";
import { useLanguage } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** تفضيل النظام لتقليل الحركة — يمنع التشغيل التلقائي عند تفعيله. */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/**
 * آراء العملاء — كاروسيل تحريري بتشغيل تلقائي هادئ (٦ ثوانٍ لكل بطاقة)
 * يتوقف عند التحويم أو التركيز أو السحب ويستأنف بعد فترة قصيرة، مع دعم
 * كامل للأزرار ولوحة المفاتيح واللمس واحترام prefers-reduced-motion.
 */
export function Testimonials({ items: source }: { items?: Testimonial[] }) {
  const { language } = useLanguage();
  const isEn = language === "en";
  const list = source && source.length > 0 ? source : fallbackTestimonials;
  const reducedMotion = usePrefersReducedMotion();
  const carousel = useHorizontalCarousel({
    autoPlay: !reducedMotion && list.length > 1,
    interval: 6000,
    loop: false,
    wheel: false,
  });

  if (list.length === 0) return null;


  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="relative isolate overflow-hidden bg-gradient-to-b from-mist to-background py-20 lg:py-28"
    >
      {/* زخارف القسم المتّجهة: دوائر متحدة المركز + علامة اقتباس كبيرة */}
      <TestimonialsDecorations />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeader
          eyebrow={isEn ? "Client stories" : "آراء العملاء"}
          title={
            isEn ? "Trust built at every stage of growth" : "ثقة نبنيها في كل مرحلة من رحلة النمو"
          }
          align="start"
          action={
            list.length > 1 ? (
              <CarouselArrows
                onPrev={carousel.prev}
                onNext={carousel.next}
                atStart={carousel.atStart}
                atEnd={carousel.atEnd}
                className="hidden sm:flex"
              />
            ) : undefined
          }
        />
      </div>

      <div
        ref={carousel.ref}
        tabIndex={0}
        role="region"
        aria-label={isEn ? "Client stories" : "آراء العملاء"}
        onKeyDown={carousel.onKeyDown}
        {...carousel.hoverProps}
        {...carousel.focusProps}

        className={cn(
          "no-scrollbar relative mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-6 outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 sm:px-6 lg:gap-6",
          carousel.dragging ? "cursor-grabbing" : "cursor-grab",
        )}
      >
        {list.map((t, index) => (
          <article
            key={t.id}
            data-slide
            aria-label={
              isEn
                ? `Testimonial ${index + 1} of ${list.length}`
                : `رأي ${index + 1} من ${list.length}`
            }
            className="relative w-[84vw] max-w-[42rem] shrink-0 snap-start overflow-hidden rounded-3xl border border-hairline/80 bg-gradient-to-br from-background to-sky/40 p-6 shadow-soft transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift sm:w-[68vw] sm:p-8 lg:w-[40rem]"
          >
            {/* علامة اقتباس زخرفية داخل كل بطاقة */}
            <span
              className="pointer-events-none absolute -top-4 left-5 select-none font-display text-8xl leading-none text-primary/10"
              aria-hidden
            >
              &rdquo;
            </span>
            <div className="relative flex items-center gap-3">
              <PersonAvatar avatarUrl={t.avatarUrl} gender={t.gender} name={t.clientName} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-semibold text-primary">{t.clientName}</span>
                <span className="truncate text-xs text-muted-foreground">{t.clientRole}</span>
              </span>
            </div>

            <p className="relative mt-6 max-w-[55ch] text-base font-normal leading-[1.9] text-pretty text-navy/80">
              {`"${t.quote}"`}
            </p>

            <div className="relative mt-6 flex items-center justify-between gap-4 border-t border-hairline/60 pt-4 text-xs font-medium text-primary">
              {t.service}
              <span className="font-display tabular-nums text-muted-foreground/60" aria-hidden>
                {String(index + 1).padStart(2, "0")} / {String(list.length).padStart(2, "0")}
              </span>
            </div>
          </article>
        ))}
      </div>
      {list.length > 1 && (
        <div className="relative mx-auto mt-2 flex max-w-7xl items-center justify-between gap-4 px-4 sm:hidden">
          <span className="font-display text-xs font-bold tabular-nums text-muted-foreground">
            {String(Math.min(carousel.activeIndex + 1, list.length)).padStart(2, "0")}
            <span className="mx-1 text-hairline">/</span>
            {String(list.length).padStart(2, "0")}
          </span>
          <CarouselArrows
            onPrev={carousel.prev}
            onNext={carousel.next}
            atStart={carousel.atStart}
            atEnd={carousel.atEnd}
          />
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {isEn
          ? `Testimonial ${Math.min(carousel.activeIndex + 1, list.length)} of ${list.length}`
          : `رأي العميل ${Math.min(carousel.activeIndex + 1, list.length)} من ${list.length}`}
      </p>
    </section>
  );
}
