import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { testimonials } from "@/data/testimonials";
import { SectionHeader } from "./section";
import { cn } from "@/lib/utils";

/**
 * آراء العملاء — أصوات تحريرية لا شريط بطاقات: رأي بارز واحد يُختار من
 * فهرس أسماء نصي بحت (بلا حدود أو ظلال)، لا تقدّم زمني تلقائي. البيانات
 * مؤقتة (isTemporary) إلى حين توفر شهادات موثّقة.
 */
export function Testimonials() {
  const [featuredId, setFeaturedId] = useState(testimonials[0]!.id);
  const featured = testimonials.find((t) => t.id === featuredId) ?? testimonials[0]!;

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

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
          <div className="relative">
            <span className="font-display block text-8xl leading-none text-primary/15" aria-hidden>
              ”
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={featured.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="-mt-6"
              >
                <blockquote className="font-display text-2xl font-bold leading-snug text-navy sm:text-3xl lg:text-[2.25rem] lg:leading-[1.25]">
                  {featured.quote}
                </blockquote>
                <figcaption className="mt-9 flex items-center gap-4 border-t border-hairline pt-6">
                  <span className="h-10 w-px shrink-0 bg-primary" aria-hidden />
                  <span className="flex flex-col">
                    <span className="text-base font-bold text-navy">{featured.clientName}</span>
                    <span className="text-sm text-muted-foreground">
                      {featured.clientRole} · {featured.service}
                    </span>
                  </span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>

          <nav aria-label="اختيار رأي عميل" className="flex flex-col">
            {testimonials.map((t, i) => {
              const active = t.id === featured.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFeaturedId(t.id)}
                  aria-current={active}
                  className={cn(
                    "group flex items-baseline gap-3 border-b border-hairline/70 py-4 text-start transition-colors first:pt-0 last:border-b-0",
                  )}
                >
                  <span
                    className={cn(
                      "font-display text-xs tabular-nums transition-colors",
                      active ? "text-primary" : "text-navy/25",
                    )}
                    aria-hidden
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span
                      className={cn(
                        "text-base font-bold transition-colors",
                        active ? "text-navy" : "text-navy/35 group-hover:text-navy/70",
                      )}
                    >
                      {t.clientName}
                    </span>
                    <span
                      className={cn(
                        "text-xs transition-colors",
                        active ? "text-muted-foreground" : "text-navy/25",
                      )}
                    >
                      {t.service}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </section>
  );
}
