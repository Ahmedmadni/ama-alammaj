import { useState } from "react";
import { motion, AnimatePresence, LayoutGroup, useReducedMotion } from "motion/react";
import { Link } from "@tanstack/react-router";
import { situations, LEAD_SOURCES, type Situation } from "@/data/journey";
import type { Service } from "@/data/services";
import { SmartLeadForm } from "./smart-lead-form";
import { cn } from "@/lib/utils";
import { motionDistance, motionDuration, motionEase } from "@/lib/motion-tokens";
import { trackUiEvent } from "@/lib/ui-analytics";

const journeySteps = ["اختر احتياجك", "أكمل بياناتك", "استلم توصيتك"] as const;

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
  const reduceMotion = useReducedMotion();
  const match = selected ? services.find((s) => s.id === selected.serviceSlug) : undefined;
  const activeStep = unlocked && match ? 2 : selected ? 1 : 0;
  const transition = reduceMotion
    ? { duration: 0 }
    : { duration: motionDuration.crossfade, ease: motionEase };

  return (
    <section
      id="smart-journey"
      aria-labelledby="smart-journey-title"
      className="border-y border-hairline bg-mist py-16 lg:py-20"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="max-w-[44rem]">
          <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            <span className="h-px w-6 bg-primary" aria-hidden />
            ابدأ من احتياجك
          </span>
          <h2
            id="smart-journey-title"
            className="font-display mt-4 text-[clamp(1.65rem,3.2vw,2.35rem)] font-semibold leading-[1.28] tracking-[-0.025em] text-balance text-navy"
          >
            ما الذي تحتاجه أعمالك؟
          </h2>
          <p className="mt-4 max-w-[42rem] text-[0.95rem] leading-[1.9] text-pretty text-muted-foreground sm:text-base">
            اختر الحالة الأقرب لاحتياجك وسنوجّهك إلى الحل المناسب.
          </p>
        </div>

        <div className="mt-8" aria-label="تقدم رحلة اختيار الخدمة">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {journeySteps.map((label, index) => (
              <div key={label} className="min-w-0">
                <div className="h-1 overflow-hidden rounded-full bg-hairline/70">
                  <motion.div
                    className="h-full origin-right rounded-full bg-primary"
                    initial={false}
                    animate={{ scaleX: index <= activeStep ? 1 : 0 }}
                    transition={transition}
                  />
                </div>
                <span
                  className={cn(
                    "mt-2 block truncate text-[0.6875rem] font-semibold sm:text-xs",
                    index <= activeStep ? "text-primary" : "text-muted-foreground/70",
                  )}
                >
                  {String(index + 1).padStart(2, "0")} · {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <LayoutGroup id="smart-journey-situations">
          <div className="mt-8 flex flex-wrap gap-2.5">
            {situations.map((s) => {
              const active = selected?.id === s.id;
              return (
                <motion.button
                  layout
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelected(active ? null : s);
                    setUnlocked(false);
                    if (!active) trackUiEvent("smart_journey_select", { situation: s.id });
                  }}
                  aria-pressed={active}
                  {...(reduceMotion ? {} : { whileTap: { scale: 0.98 } })}
                  className={cn(
                    "relative isolate overflow-hidden rounded-2xl border px-4 py-3 text-start text-sm transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                    active
                      ? "border-primary font-bold text-primary shadow-soft"
                      : "border-hairline bg-background/60 text-navy/75 hover:border-primary hover:text-navy",
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="active-situation"
                      className="absolute inset-0 -z-10 bg-background"
                      transition={transition}
                    />
                  )}
                  <span className="relative">{s.label}</span>
                </motion.button>
              );
            })}
          </div>
        </LayoutGroup>

        <p className="sr-only" aria-live="polite">
          {unlocked && match
            ? "اكتملت البيانات وظهرت التوصية المناسبة."
            : selected
              ? `تم اختيار: ${selected.label}. الخطوة التالية هي إكمال البيانات.`
              : "اختر الحالة الأقرب لاحتياجك للبدء."}
        </p>

        <AnimatePresence mode="wait" initial={false}>
          {selected && !unlocked && (
            <motion.div
              key={`form-${selected.id}`}
              initial={{ opacity: 0, y: motionDistance.reveal }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={transition}
              className="mt-8"
            >
              <SmartLeadForm
                context={{
                  situation: selected.id,
                  service: selected.serviceLabel,
                  source: LEAD_SOURCES.smartJourney,
                  step: "smart-journey",
                }}
                onUnlock={() => {
                  setUnlocked(true);
                  trackUiEvent("smart_journey_recommendation", {
                    situation: selected.id,
                    service: selected.serviceSlug,
                  });
                }}
                unlocked={unlocked}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          {selected && match && unlocked && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: motionDistance.reveal }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={transition}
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
