import { useCallback, useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { testimonials } from "@/data/site";
import { SectionHeader } from "./section";

/** آراء العملاء — عرض تلقائي مع حركات دخول/خروج وإيقاف عند التحويم. */
export function Testimonials() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = testimonials.length;

  const go = useCallback((d: 1 | -1) => setI((v) => (v + d + n) % n), [n]);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), 5000);
    return () => clearInterval(t);
  }, [paused, n]);

  const t = testimonials[i]!;

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="bg-mist py-20 lg:py-28"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <SectionHeader
          eyebrow="آراء العملاء"
          title="ماذا يقول من عملنا معهم"
          subtitle="نماذج توضيحية لتجارب عملاء في مراحل مختلفة من رحلة النمو."
        />

        <div className="relative mt-10 min-h-[16rem] rounded-3xl border border-hairline bg-background p-6 shadow-soft sm:p-10">
          <AnimatePresence mode="wait">
            <motion.figure
              key={t.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              itemScope
              itemType="https://schema.org/Review"
            >
              <span className="text-4xl leading-none text-primary/25" aria-hidden>
                ❞
              </span>
              <blockquote
                itemProp="reviewBody"
                className="mt-2 text-base leading-loose text-navy sm:text-lg"
              >
                {t.quote}
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3">
                <span
                  className="grid h-12 w-12 place-items-center rounded-2xl bg-sky text-sm font-bold text-primary"
                  aria-hidden
                >
                  {t.initials}
                </span>
                <span className="flex flex-col">
                  <span className="text-sm font-bold text-navy" itemProp="author">
                    {t.name}
                  </span>
                  <span className="text-xs text-muted-foreground">{t.role}</span>
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between">
            <div className="flex gap-2">
              {testimonials.map((x, idx) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => setI(idx)}
                  aria-label={`رأي رقم ${idx + 1}`}
                  aria-current={idx === i}
                  className={
                    idx === i
                      ? "h-2 w-7 rounded-full bg-primary transition-all"
                      : "h-2 w-2 rounded-full bg-hairline transition-all hover:bg-primary/50"
                  }
                />
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="الرأي التالي"
                className="grid h-10 w-10 place-items-center rounded-full border border-hairline text-navy transition-colors hover:border-primary hover:text-primary"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="الرأي السابق"
                className="grid h-10 w-10 place-items-center rounded-full border border-hairline text-navy transition-colors hover:border-primary hover:text-primary"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
