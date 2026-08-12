import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Link } from "@tanstack/react-router";
import { situations, LEAD_SOURCES, type Situation } from "@/data/journey";
import type { Service } from "@/data/services";
import { SmartLeadForm } from "./smart-lead-form";
import { cn } from "@/lib/utils";

/**
 * رحلة الخدمة الذكية — جسر تحويل مختصر بين قسم الخدمات و"لماذا AMA":
 * يختار الزائر الحالة الأقرب له فيصل مباشرة إلى خدمة قائمة فعلًا، مع تمرير
 * سياق (الخدمة + الحالة + المصدر) إلى نموذج الطلب بلا إعادة اختيار.
 * لا ادعاء بوجود ذكاء اصطناعي: التوجيه قائم على ربط ثابت ومعلن.
 */
export function SmartJourney({ services }: { services: Service[] }) {
  const [selected, setSelected] = useState<Situation | null>(null);
  // التوصية لا تظهر قبل أن يشاركنا الزائر بياناته، فيصل الاحتياج إلى الفريق
  // حتى لو لم يكمل الطلب.
  const [unlocked, setUnlocked] = useState(false);
  const match = selected ? services.find((s) => s.id === selected.serviceSlug) : undefined;

  return (
    <section
      id="smart-journey"
      aria-labelledby="smart-journey-title"
      className="border-y border-hairline bg-mist py-16 lg:py-20"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            <span className="h-px w-6 bg-primary" aria-hidden />
            ابدأ من احتياجك
          </span>
          <h2
            id="smart-journey-title"
            className="font-display mt-4 text-2xl font-extrabold text-navy sm:text-3xl"
          >
            ما الذي تحتاجه أعمالك؟
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            اختر الحالة الأقرب لاحتياجك وسنوجّهك إلى الحل المناسب.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-2.5">
          {situations.map((s) => {
            const active = selected?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSelected(active ? null : s);
                  setUnlocked(false);
                }}
                aria-pressed={active}
                className={cn(
                  "rounded-2xl border px-4 py-3 text-start text-sm transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                  active
                    ? "border-primary bg-background font-bold text-primary shadow-soft"
                    : "border-hairline bg-background/60 text-navy/75 hover:border-primary hover:text-navy",
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {selected && !unlocked && (
            <motion.div
              key={`form-${selected.id}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8"
            >
              <SmartLeadForm
                context={{
                  situation: selected.id,
                  service: selected.serviceLabel,
                  source: LEAD_SOURCES.smartJourney,
                  step: "smart-journey",
                }}
                onUnlock={() => setUnlocked(true)}
                unlocked={unlocked}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          {selected && match && unlocked && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 overflow-hidden rounded-3xl border border-hairline bg-background shadow-soft"
            >
              <div className="grid gap-0 sm:grid-cols-[0.8fr_1.2fr]">
                <img
                  src={match.image}
                  alt={match.title}
                  loading="lazy"
                  className="img-editorial h-40 w-full object-cover sm:h-full"
                />
                <div className="p-6 sm:p-8">
                  <span className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
                    الحل المقترح
                  </span>
                  <h3 className="font-display mt-3 text-xl font-bold text-navy sm:text-2xl">
                    {match.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{match.desc}</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      to="/request"
                      search={{
                        service: selected.serviceLabel,
                        situation: selected.id,
                        source: LEAD_SOURCES.smartJourney,
                      }}
                      className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-secondary"
                    >
                      اطلب هذه الخدمة
                    </Link>
                    <Link
                      to="/solutions/$slug"
                      params={{ slug: match.id }}
                      className="rounded-full border border-hairline px-6 py-3 text-sm font-semibold text-navy transition-colors hover:border-primary hover:text-primary"
                    >
                      استكشف الخدمة
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
