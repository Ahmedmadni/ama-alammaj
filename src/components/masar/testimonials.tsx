import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { testimonials } from "@/data/testimonials";
import { SectionHeader, Reveal } from "./section";
import { cn } from "@/lib/utils";

/**
 * آراء العملاء — تركيبة تحريرية ثابتة (لا شريط دوّار): رأي بارز واحد
 * ومعاينات لبقية الآراء، اختيار الرأي البارز بنقرة بدل التقدّم الزمني
 * التلقائي. البيانات مؤقتة (isTemporary) إلى حين توفر شهادات حقيقية.
 */
export function Testimonials() {
  const [featuredId, setFeaturedId] = useState(testimonials[0]!.id);
  const featured = testimonials.find((t) => t.id === featuredId) ?? testimonials[0]!;
  const others = testimonials.filter((t) => t.id !== featured.id);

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

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="relative overflow-hidden rounded-3xl border border-hairline bg-background p-8 shadow-soft sm:p-12">
            <span className="font-display text-7xl leading-none text-primary/15" aria-hidden>
              ”
            </span>
            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={featured.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                className="-mt-4"
              >
                <blockquote className="font-display text-xl font-bold leading-snug text-navy sm:text-2xl lg:text-[1.75rem]">
                  {featured.quote}
                </blockquote>
                <figcaption className="mt-8 flex items-center gap-4 border-t border-hairline pt-6">
                  <span className="h-9 w-px shrink-0 bg-primary" aria-hidden />
                  <span className="flex flex-col">
                    <span className="text-sm font-bold text-navy">{featured.clientName}</span>
                    <span className="text-xs text-muted-foreground">
                      {featured.clientRole} · {featured.service}
                    </span>
                  </span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>

          <div className="flex flex-col gap-3">
            {others.map((t, i) => (
              <Reveal key={t.id} delay={0.05 + i * 0.04}>
                <button
                  type="button"
                  onClick={() => setFeaturedId(t.id)}
                  className={cn(
                    "group flex w-full flex-col gap-2 rounded-2xl border border-hairline bg-background p-5 text-start shadow-soft transition-colors hover:border-primary",
                  )}
                >
                  <p className="line-clamp-2 text-sm leading-relaxed text-navy/80">{t.quote}</p>
                  <span className="mt-1 flex items-center justify-between">
                    <span className="text-xs font-bold text-navy">{t.clientName}</span>
                    <span
                      className="text-xs font-semibold text-primary opacity-0 transition-opacity group-hover:opacity-100"
                      aria-hidden
                    >
                      عرض الرأي ←
                    </span>
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
